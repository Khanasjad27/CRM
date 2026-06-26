import User from '../models/User.js';
import Lead from '../models/Lead.js';
import Reminder from '../models/Reminder.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { sendRealtimeNotification } from '../config/socket.js';
import { sendMail } from './mailService.js';

export const evaluateLeadScore = async (lead, oldScore = 0, updatingUserId = null) => {
  const score = lead.score;
  let newStatus = 'Cold';
  
  if (score >= 31 && score <= 70) {
    newStatus = 'Cool';
  } else if (score >= 71) {
    newStatus = 'Hot';
  }
  
  const statusChanged = lead.status !== newStatus;
  lead.status = newStatus;
  
  // Escalation if transitioned to Hot
  const transitionedToHot = score >= 71 && (oldScore < 71 || !oldScore);
  
  if (transitionedToHot) {
    // Find expert manager
    let expert = await User.findOne({ role: 'Manager' });
    if (!expert) {
      expert = await User.findOne({ role: 'Admin' });
    }
    
    if (expert) {
      lead.assignedTo = expert._id;
      
      // Create follow-up task due tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const reminder = new Reminder({
        title: `Hot Lead Escalation Follow-up: ${lead.name}`,
        dueDate: tomorrow,
        completed: false,
        leadId: lead._id,
        userId: expert._id,
      });
      await reminder.save();
      
      // Create Notification
      const notification = new Notification({
        title: '🔥 Hot Lead Escalation Alert',
        message: `Lead "${lead.name}" has scored ${score} (Hot) and has been auto-assigned to you for immediate action.`,
        userId: expert._id,
        isRead: false,
      });
      await notification.save();
      
      // Send Socket
      sendRealtimeNotification(expert._id, notification);
      
      // Send Email
      const text = `Hi ${expert.name},\n\nLead "${lead.name}" has been scored Hot (${score}/100) and auto-assigned to you.\n\nA follow-up reminder has been added for tomorrow.\n\nBest,\nLeadFlow CRM`;
      await sendMail({
        to: expert.email,
        subject: `🔥 Hot Lead Escalation: ${lead.name}`,
        text,
      });
      
      // Create Activity Log
      const activity = new ActivityLog({
        action: `Lead score increased to ${score} (Hot). Lead auto-assigned to Manager/Admin ${expert.name} and follow-up reminder created.`,
        userId: updatingUserId || expert._id,
        leadId: lead._id,
      });
      await activity.save();
    }
  } else if (statusChanged && updatingUserId) {
    // Create simple activity log
    const activity = new ActivityLog({
      action: `Lead status updated to ${newStatus} (Score: ${score}).`,
      userId: updatingUserId,
      leadId: lead._id,
    });
    await activity.save();
  }
  
  return lead;
};
