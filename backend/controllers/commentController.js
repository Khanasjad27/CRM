import Comment from '../models/Comment.js';
import Lead from '../models/Lead.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { sendRealtimeNotification } from '../config/socket.js';

export const getComments = async (req, res, next) => {
  try {
    const { leadId } = req.params;

    // Check lead access
    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    if (req.user.role === 'Agent' && lead.assignedTo?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied to this lead comments' });
    }

    const comments = await Comment.find({ leadId })
      .populate('userId', 'name email role avatar')
      .sort({ createdAt: 1 });

    res.json(comments);
  } catch (error) {
    next(error);
  }
};

export const createComment = async (req, res, next) => {
  try {
    const { message, leadId, mentions = [] } = req.body;

    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Check lead access
    if (req.user.role === 'Agent' && lead.assignedTo?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const comment = new Comment({
      message,
      leadId,
      userId: req.user.id,
      mentions,
    });

    await comment.save();

    // Populate user info for immediate frontend display
    await comment.populate('userId', 'name email role avatar');

    // Handle mentions: create notifications and socket notifications
    if (mentions.length > 0) {
      for (const mentionUserId of mentions) {
        // Prevent mentioning oneself
        if (mentionUserId.toString() === req.user.id) continue;

        const notification = new Notification({
          title: '💬 Mentioned in Comment',
          message: `${req.user.name} mentioned you in a comment on lead "${lead.name}": "${message.substring(0, 40)}${message.length > 40 ? '...' : ''}"`,
          userId: mentionUserId,
          isRead: false,
        });

        await notification.save();
        sendRealtimeNotification(mentionUserId, notification);
      }
    }

    // Create activity log
    const activity = new ActivityLog({
      action: `Comment added by ${req.user.name}: "${message.substring(0, 30)}${message.length > 30 ? '...' : ''}"`,
      userId: req.user.id,
      leadId: lead._id,
    });
    await activity.save();

    res.status(201).json(comment);
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Only comment owner or Admin can delete comment
    if (comment.userId.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Access denied: You can only delete your own comments' });
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    next(error);
  }
};
