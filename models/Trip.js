const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  homeCity: {
    type: String,
    required: true,
    trim: true
  },

  homeState: {
    type: String,
    required: true,
    trim: true
  },

  drivingTime: {
    type: String,
    required: true
  },

  routeStates: {
    type: [String],
    required: true
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Trip", tripSchema);