import User from '../models/User.js';

export const seedDemoUsers = async () => {
  try {
    const adminEmail = 'admin@crm.com';
    const adminExists = await User.findOne({ email: adminEmail });
    
    if (!adminExists) {
      console.log('🌱 Database is empty of demo accounts. Seeding defaults...');
      
      const admin = new User({
        name: 'Demo Admin User',
        email: adminEmail,
        password: 'password123',
        role: 'Admin',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
      });
      await admin.save();

      const manager = new User({
        name: 'Demo Manager User',
        email: 'manager@crm.com',
        password: 'password123',
        role: 'Manager',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
      });
      await manager.save();

      const agent = new User({
        name: 'Demo Agent User',
        email: 'agent@crm.com',
        password: 'password123',
        role: 'Agent',
        avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=150&h=150&q=80',
      });
      await agent.save();

      console.log('✅ Demo accounts seeded successfully:');
      console.log('  - Admin: admin@crm.com / password123');
      console.log('  - Manager: manager@crm.com / password123');
      console.log('  - Agent: agent@crm.com / password123');
    }
  } catch (error) {
    console.error('Error seeding demo accounts:', error.message);
  }
};
