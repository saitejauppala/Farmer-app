const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/team_dashboard';

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    autoIndex: true,
  });

  // eslint-disable-next-line no-console
  console.log('MongoDB connected');
};

module.exports = connectDB;
