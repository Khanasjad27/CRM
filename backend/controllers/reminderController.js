import Reminder from '../models/Reminder.js';
import Lead from '../models/Lead.js';

export const getReminders = async (req, res, next) => {
  try {
    const query = {};

    // Role-based restrictions
    if (req.user.role === 'Agent') {
      query.userId = req.user.id;
    } else if (req.query.userId) {
      query.userId = req.query.userId;
    }

    // Optional filter by lead
    if (req.query.leadId) {
      query.leadId = req.query.leadId;
    }

    // Optional filter by completed
    if (req.query.completed !== undefined) {
      query.completed = req.query.completed === 'true';
    }

    const reminders = await Reminder.find(query)
      .populate('leadId', 'name company status')
      .populate('userId', 'name role')
      .sort({ dueDate: 1 });

    res.json(reminders);
  } catch (error) {
    next(error);
  }
};

export const createReminder = async (req, res, next) => {
  try {
    const { title, dueDate, leadId, userId } = req.body;

    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // If assignee isn't specified, assign to req.user.id (current user)
    const targetUserId = userId || req.user.id;

    const reminder = new Reminder({
      title,
      dueDate,
      completed: false,
      leadId,
      userId: targetUserId,
    });

    await reminder.save();
    await reminder.populate('leadId', 'name company status');

    res.status(201).json(reminder);
  } catch (error) {
    next(error);
  }
};

export const updateReminder = async (req, res, next) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) {
      return res.status(404).json({ message: 'Reminder not found' });
    }

    // Agent access control
    if (req.user.role === 'Agent' && reminder.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied to this reminder' });
    }

    const { title, dueDate, completed } = req.body;

    if (title !== undefined) reminder.title = title;
    if (dueDate !== undefined) reminder.dueDate = dueDate;
    if (completed !== undefined) reminder.completed = completed;

    await reminder.save();
    await reminder.populate('leadId', 'name company status');

    res.json(reminder);
  } catch (error) {
    next(error);
  }
};

export const deleteReminder = async (req, res, next) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) {
      return res.status(404).json({ message: 'Reminder not found' });
    }

    // Agent access control
    if (req.user.role === 'Agent' && reminder.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Reminder.findByIdAndDelete(req.params.id);
    res.json({ message: 'Reminder deleted successfully' });
  } catch (error) {
    next(error);
  }
};
