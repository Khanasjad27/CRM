import Lead from '../models/Lead.js';
import User from '../models/User.js';
import Comment from '../models/Comment.js';
import Reminder from '../models/Reminder.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { evaluateLeadScore } from '../services/leadScoringService.js';
import { sendRealtimeNotification } from '../config/socket.js';
import fs from 'fs';
import csv from 'csv-parser';
import mongoose from 'mongoose';

export const getLeads = async (req, res, next) => {
  try {
    const { status, source, search, assignedTo, scoreMin, scoreMax, page = 1, limit = 10 } = req.query;
    
    const query = {};
    
    // Role-based restrictions
    if (req.user.role === 'Agent') {
      query.assignedTo = req.user.id;
    } else if (assignedTo) {
      query.assignedTo = assignedTo;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Source filter
    if (source) {
      query.source = source;
    }

    // Score range filter
    if (scoreMin !== undefined || scoreMax !== undefined) {
      query.score = {};
      if (scoreMin !== undefined) query.score.$gte = parseInt(scoreMin);
      if (scoreMax !== undefined) query.score.$lte = parseInt(scoreMax);
    }

    // Search filter (searches name, email, company)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const totalLeads = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email role avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      leads,
      pagination: {
        totalLeads,
        totalPages: Math.ceil(totalLeads / limitNum),
        currentPage: pageNum,
        limit: limitNum,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getLeadById = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id).populate('assignedTo', 'name email role avatar');
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Agent access control
    if (req.user.role === 'Agent' && lead.assignedTo?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: Lead not assigned to you' });
    }

    res.json(lead);
  } catch (error) {
    next(error);
  }
};

export const createLead = async (req, res, next) => {
  try {
    const { name, email, phone, company, source, score = 0, assignedTo, notes } = req.body;

    const lead = new Lead({
      name,
      email,
      phone,
      company,
      source,
      score,
      assignedTo: assignedTo || null,
      notes,
    });

    // Run scoring escalation logic
    await evaluateLeadScore(lead, 0, req.user.id);
    await lead.save();

    // Trigger Notification for non-Hot assignee if assigned
    if (lead.assignedTo && lead.status !== 'Hot') {
      const notification = new Notification({
        title: 'New Lead Assigned',
        message: `Lead "${lead.name}" has been assigned to you by ${req.user.name}.`,
        userId: lead.assignedTo,
        isRead: false,
      });
      await notification.save();
      sendRealtimeNotification(lead.assignedTo, notification);
    }

    // Create general Activity Log
    const activity = new ActivityLog({
      action: `Lead created by ${req.user.name}.`,
      userId: req.user.id,
      leadId: lead._id,
    });
    await activity.save();

    res.status(201).json(lead);
  } catch (error) {
    next(error);
  }
};

export const updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Agent access control
    if (req.user.role === 'Agent' && lead.assignedTo?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: Lead not assigned to you' });
    }

    const oldScore = lead.score;
    const oldAssignee = lead.assignedTo?.toString();
    const { name, email, phone, company, source, score, assignedTo, notes, status } = req.body;

    if (name !== undefined) lead.name = name;
    if (email !== undefined) lead.email = email;
    if (phone !== undefined) lead.phone = phone;
    if (company !== undefined) lead.company = company;
    if (source !== undefined) lead.source = source;
    if (score !== undefined) lead.score = parseInt(score);
    if (assignedTo !== undefined) lead.assignedTo = assignedTo || null;
    if (notes !== undefined) lead.notes = notes;
    if (status !== undefined) lead.status = status; // allow override

    // Evaluate scoring
    await evaluateLeadScore(lead, oldScore, req.user.id);
    await lead.save();

    // Reassigned Notification (If assignee changed and not escalated as hot)
    if (lead.assignedTo && lead.assignedTo.toString() !== oldAssignee && lead.status !== 'Hot') {
      const notification = new Notification({
        title: 'Lead Reassigned',
        message: `Lead "${lead.name}" has been assigned to you by ${req.user.name}.`,
        userId: lead.assignedTo,
        isRead: false,
      });
      await notification.save();
      sendRealtimeNotification(lead.assignedTo, notification);
    }

    // Log update action
    const activity = new ActivityLog({
      action: `Lead details updated by ${req.user.name}.`,
      userId: req.user.id,
      leadId: lead._id,
    });
    await activity.save();

    res.json(lead);
  } catch (error) {
    next(error);
  }
};

export const deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Cascade delete related records
    await Lead.findByIdAndDelete(req.params.id);
    await Comment.deleteMany({ leadId: req.params.id });
    await Reminder.deleteMany({ leadId: req.params.id });
    await ActivityLog.deleteMany({ leadId: req.params.id });

    res.json({ message: 'Lead deleted successfully along with its comments, reminders, and activity logs' });
  } catch (error) {
    next(error);
  }
};

export const importLeads = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'CSV file is required for importing' });
    }

    const results = [];
    const readStream = fs.createReadStream(req.file.path);
    
    // Parse CSV
    const parsePromise = new Promise((resolve, reject) => {
      readStream
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('error', (err) => reject(err))
        .on('end', () => resolve(results));
    });

    const parsedData = await parsePromise;
    
    // Delete temp upload file
    try {
      fs.unlinkSync(req.file.path);
    } catch (unlinkErr) {
      console.error('Failed to unlink temp CSV file:', unlinkErr);
    }

    let importCount = 0;
    
    // Process items sequentially to run escalation service correctly
    for (const row of parsedData) {
      // Normalize keys (case insensitive)
      const name = row.Name || row.name || '';
      const email = row.Email || row.email || '';
      const phone = row.Phone || row.phone || '';
      const company = row.Company || row.company || '';
      const source = row.Source || row.source || 'CSV Import';
      const scoreRaw = row.Score || row.score || 0;
      const notes = row.Notes || row.notes || '';
      
      if (!name || !email) continue; // skip invalid rows

      const lead = new Lead({
        name,
        email,
        phone,
        company,
        source,
        score: parseInt(scoreRaw) || 0,
        notes,
      });

      await evaluateLeadScore(lead, 0, req.user.id);
      await lead.save();

      const activity = new ActivityLog({
        action: `Lead imported via CSV by ${req.user.name}.`,
        userId: req.user.id,
        leadId: lead._id,
      });
      await activity.save();
      
      importCount++;
    }

    res.json({
      message: `Successfully imported ${importCount} leads.`,
      count: importCount,
    });
  } catch (error) {
    next(error);
  }
};

export const exportLeads = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'Agent') {
      query.assignedTo = req.user.id;
    }

    const leads = await Lead.find(query).populate('assignedTo', 'name');

    // Create CSV content manually
    let csvContent = 'ID,Name,Email,Phone,Company,Source,Status,Score,Assigned To,Created At\n';
    
    leads.forEach((lead) => {
      const escape = (val) => {
        if (!val) return '';
        const stringVal = val.toString().replace(/"/g, '""');
        return `"${stringVal}"`;
      };
      
      csvContent += `${lead._id},${escape(lead.name)},${escape(lead.email)},${escape(lead.phone)},${escape(lead.company)},${escape(lead.source)},${escape(lead.status)},${lead.score},${escape(lead.assignedTo?.name || 'Unassigned')},${lead.createdAt.toISOString()}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=leads_export.csv');
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

export const getLeadActivity = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find({ leadId: req.params.id })
      .populate('userId', 'name role avatar')
      .sort({ createdAt: -1 });
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

export const createLeadCapturedExternally = async (req, res, next) => {
  try {
    const { name, email, phone, company, source = 'Web Form', score = 10, notes } = req.body;

    const lead = new Lead({
      name,
      email,
      phone,
      company,
      source,
      score,
      notes,
    });

    // Evaluate scoring auto escalation (escalates Hot leads to Manager/Admin)
    await evaluateLeadScore(lead, 0, null);
    await lead.save();

    const adminUser = await User.findOne({ role: 'Admin' });

    // Trigger Notification for assignee if assigned (and not Hot, since evaluateLeadScore handles Hot)
    if (lead.assignedTo && lead.status !== 'Hot') {
      const notification = new Notification({
        title: '🔔 Lead Captured & Assigned',
        message: `Lead "${lead.name}" was captured via external form and auto-assigned to you.`,
        userId: lead.assignedTo,
        isRead: false,
      });
      await notification.save();
      sendRealtimeNotification(lead.assignedTo, notification);
    }

    // Register Activity Log
    const activity = new ActivityLog({
      action: `Lead automatically captured via external ${source} webhook form.`,
      userId: lead.assignedTo || adminUser?._id || mongoose.Types.ObjectId(),
      leadId: lead._id,
    });
    await activity.save();

    res.status(201).json({
      message: 'Lead captured successfully',
      lead,
    });
  } catch (error) {
    next(error);
  }
};
