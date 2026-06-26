import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Resolve directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Imports
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Lead from '../models/Lead.js';
import Reminder from '../models/Reminder.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { evaluateLeadScore } from '../services/leadScoringService.js';
import { initMailTransporter } from '../services/mailService.js';

const runVerification = async () => {
  console.log('--- 🛡️ LEADFLOW CRM API VERIFICATION ---');
  
  // Connect to DB
  await connectDB();
  await initMailTransporter();

  try {
    // 1. Clear previous test records
    console.log('\n🧹 Cleaning previous test data...');
    await User.deleteMany({ email: /test-verify/ });
    
    // 2. Seed test roles
    console.log('👥 Seeding test roles...');
    const admin = new User({
      name: 'Test Verify Admin',
      email: 'admin.test-verify@crm.com',
      password: 'password123',
      role: 'Admin',
    });
    await admin.save();
    
    const manager = new User({
      name: 'Test Verify Manager',
      email: 'manager.test-verify@crm.com',
      password: 'password123',
      role: 'Manager',
    });
    await manager.save();
    
    const agent = new User({
      name: 'Test Verify Agent',
      email: 'agent.test-verify@crm.com',
      password: 'password123',
      role: 'Agent',
    });
    await agent.save();
    console.log(`✅ Roles seeded successfully. Agent ID: ${agent._id}`);

    // 3. Create a Cold Lead assigned to the Agent
    console.log('\n📁 Creating a Cold Lead assigned to Agent...');
    const lead = new Lead({
      name: 'John Test Lead',
      email: 'john.test@client.com',
      phone: '+1 555-0199',
      company: 'Test Client Inc',
      source: 'Website',
      score: 15,
      assignedTo: agent._id,
      notes: 'Initial cold contact',
    });
    await evaluateLeadScore(lead, 0, agent._id);
    await lead.save();
    console.log(`✅ Cold Lead registered. Status: ${lead.status} (Score: ${lead.score})`);

    // 4. Trigger Lead Scoring Escalation (Score -> 85, transitioning to Hot)
    console.log('\n🔥 Upgrading lead score to 85 (Hot Lead) to test automatic escalation...');
    const oldScore = lead.score;
    lead.score = 85;
    
    // Evaluate score update
    await evaluateLeadScore(lead, oldScore, agent._id);
    await lead.save();

    console.log(`\n🔍 Verifying escalation effects:`);
    console.log(`- Lead Status updated: ${lead.status} (Expected: Hot)`);
    console.log(`- Lead Reassigned: ${lead.assignedTo.toString() === manager._id.toString() ? 'Manager' : 'Unassigned'} (Expected: Manager)`);

    // Assert Status and Reassignment
    if (lead.status !== 'Hot') throw new Error('Escalation failed: Status is not Hot');
    if (lead.assignedTo.toString() !== manager._id.toString()) {
      throw new Error('Escalation failed: Lead was not reassigned to the Manager');
    }

    // 5. Verify follow-up task creation
    const task = await Reminder.findOne({ leadId: lead._id, userId: manager._id });
    if (!task) throw new Error('Escalation failed: Follow-up reminder task was not created');
    console.log(`- Follow-up task created: "${task.title}" (Due: ${task.dueDate})`);

    // 6. Verify Database Notification
    const alert = await Notification.findOne({ userId: manager._id });
    if (!alert) throw new Error('Escalation failed: Database notification was not registered');
    console.log(`- DB notification created: "${alert.title}" - "${alert.message}"`);

    // 7. Verify Activity Log Audit Trail
    const logs = await ActivityLog.find({ leadId: lead._id });
    console.log(`- Activity log count: ${logs.length} entries registered.`);
    logs.forEach(log => console.log(`  └─ [Audit] ${log.action}`));

    console.log('\n🎉 ALL BACKEND VERIFICATIONS COMPLETED SUCCESSFULLY!');
  } catch (error) {
    console.error('\n❌ VERIFICATION TEST FAILED:', error.message);
  } finally {
    // Clean up connections
    await mongoose.connection.close();
    console.log('\n🔌 MongoDB connection closed.');
    process.exit(0);
  }
};

runVerification();
