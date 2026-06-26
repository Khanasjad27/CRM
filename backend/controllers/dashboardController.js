import Lead from '../models/Lead.js';
import User from '../models/User.js';
import Reminder from '../models/Reminder.js';
import ActivityLog from '../models/ActivityLog.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const role = req.user.role;
    const userId = req.user.id;

    // Base query for leads based on role
    const leadQuery = {};
    if (role === 'Agent') {
      leadQuery.assignedTo = userId;
    }

    // 1. General Metrics
    const totalLeads = await Lead.countDocuments(leadQuery);
    const totalUsers = role !== 'Agent' ? await User.countDocuments({}) : 0;
    
    // Calculate conversion rate: leads with score >= 75 (Closed Won / Hot)
    const convertedLeads = await Lead.countDocuments({
      ...leadQuery,
      score: { $gte: 75 },
    });
    
    const conversionRate = totalLeads > 0 ? parseFloat(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;
    
    // Mock Revenue: calculate as $500 per converted lead (score >= 75) plus $100 for other active leads (score >= 30)
    const baseRevenue = convertedLeads * 500;
    const activeLeads = await Lead.countDocuments({ ...leadQuery, score: { $gte: 30, $lt: 75 } });
    const totalRevenue = baseRevenue + activeLeads * 100;

    // Reminders / Task count
    const reminderQuery = { userId };
    const totalReminders = await Reminder.countDocuments({ ...reminderQuery, completed: false });

    // Today's tasks (due today, incomplete)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    
    const todaysTasks = await Reminder.countDocuments({
      userId,
      completed: false,
      dueDate: { $gte: todayStart, $lte: todayEnd },
    });

    // 2. Charts Aggregation

    // Chart A: Lead Status (Cold, Cool, Hot)
    const coldCount = await Lead.countDocuments({ ...leadQuery, status: 'Cold' });
    const coolCount = await Lead.countDocuments({ ...leadQuery, status: 'Cool' });
    const hotCount = await Lead.countDocuments({ ...leadQuery, status: 'Hot' });
    
    const statusData = [
      { name: 'Cold', value: coldCount, color: '#94a3b8' },
      { name: 'Cool', value: coolCount, color: '#38bdf8' },
      { name: 'Hot', value: hotCount, color: '#f87171' },
    ];

    // Chart B: Sales Funnel (Score Mapping)
    // Contacted (score 0-20), Qualified (21-50), Proposal (51-75), Closed Won (76-100)
    const contacted = await Lead.countDocuments({ ...leadQuery, score: { $lte: 20 } });
    const qualified = await Lead.countDocuments({ ...leadQuery, score: { $gt: 20, $lte: 50 } });
    const proposal = await Lead.countDocuments({ ...leadQuery, score: { $gt: 50, $lte: 75 } });
    const closedWon = await Lead.countDocuments({ ...leadQuery, score: { $gt: 75 } });

    const funnelData = [
      { stage: 'Contacted', value: contacted },
      { stage: 'Qualified', value: qualified },
      { stage: 'Proposal', value: proposal },
      { stage: 'Closed Won', value: closedWon },
    ];

    // Chart C: Monthly Lead Trends (Grouped by created month, last 6 months)
    const monthlyTrends = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const startOfMonth = new Date(d.getFullYear(), d.getMonth(), 1);
      const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      
      const count = await Lead.countDocuments({
        ...leadQuery,
        createdAt: { $gte: startOfMonth, $lte: endOfMonth },
      });
      
      monthlyTrends.push({
        month: months[startOfMonth.getMonth()],
        count,
      });
    }

    // Chart D: User Productivity (Admin/Manager only)
    let userProductivity = [];
    if (role !== 'Agent') {
      const agents = await User.find({ role: { $in: ['Agent', 'Manager'] } });
      
      for (const agent of agents) {
        const agentLeadsCount = await Lead.countDocuments({ assignedTo: agent._id });
        const agentCold = await Lead.countDocuments({ assignedTo: agent._id, status: 'Cold' });
        const agentCool = await Lead.countDocuments({ assignedTo: agent._id, status: 'Cool' });
        const agentHot = await Lead.countDocuments({ assignedTo: agent._id, status: 'Hot' });
        
        const agentConverted = await Lead.countDocuments({ assignedTo: agent._id, score: { $gte: 75 } });
        const agentConversionPct = agentLeadsCount > 0 ? Math.round((agentConverted / agentLeadsCount) * 100) : 0;

        userProductivity.push({
          name: agent.name,
          cold: agentCold,
          cool: agentCool,
          hot: agentHot,
          conversion: agentConversionPct,
          total: agentLeadsCount,
        });
      }
    }

    // 3. Recent Activity Logs (Admin/Manager gets system logs, Agent gets self-associated lead logs)
    let activityLogQuery = {};
    if (role === 'Agent') {
      // Find leads assigned to agent, then find logs for those leads
      const agentLeads = await Lead.find({ assignedTo: userId }).select('_id');
      const leadIds = agentLeads.map(l => l._id);
      activityLogQuery = { leadId: { $in: leadIds } };
    }

    const recentActivities = await ActivityLog.find(activityLogQuery)
      .populate('userId', 'name role avatar')
      .populate('leadId', 'name company')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      metrics: {
        totalLeads,
        totalUsers,
        totalRevenue,
        conversionRate,
        totalReminders,
        todaysTasks,
      },
      charts: {
        statusData,
        funnelData,
        monthlyTrends,
        userProductivity,
      },
      recentActivities,
    });
  } catch (error) {
    next(error);
  }
};
