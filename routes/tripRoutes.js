const express = require("express");
const axios = require("axios");

const Trip = require("../models/Trip");
const stateFlowers = require("../data/stateFlowers");
const routeStates = require("../data/routeStates");

const router = express.Router();

// UMD College Park starting location
const UMD_ADDRESS = "University of Maryland, College Park, MD";

// Home page with form
router.get("/", (req, res) => {
  res.render("index");
});

// Handle form submission
router.post("/trip", async (req, res) => {
  try {
    const { name, homeCity, homeState } = req.body;

    if (!name || !homeCity || !homeState) {
      return res.status(400).send("Please fill out all fields.");
    }

    const destination = `${homeCity}, ${homeState}`;

    // Get route states from our routeStates data file
    const statesOnRoute = routeStates[homeState];

    if (!statesOnRoute) {
      return res
        .status(400)
        .send("Sorry, we do not have route data for that state yet.");
    }

    // Get real driving time using OpenRouteService API
    const drivingTime = await getDrivingTime(UMD_ADDRESS, destination);

    // Get flower info and image URL for each state on the route
    const flowersOnRoute = statesOnRoute.map(function (state) {
      return {
        state: state,
        flower: stateFlowers[state]?.flower || "Unknown flower",
        image: stateFlowers[state]?.image || ""
      };
    });

    // Save trip to MongoDB
    const newTrip = new Trip({
      name,
      homeCity,
      homeState,
      drivingTime,
      routeStates: statesOnRoute
    });

    await newTrip.save();

    // Show result page
    res.render("result", {
      trip: newTrip,
      flowersOnRoute: flowersOnRoute
    });

  } catch (error) {
    console.error("Error creating trip:", error);
    res.status(500).send("Something went wrong while creating your trip.");
  }
});

// Recent trips page
router.get("/recent-trips", async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 }).limit(10);

    res.render("recentTrips", {
      trips: trips
    });

  } catch (error) {
    console.error("Error getting recent trips:", error);
    res.status(500).send("Something went wrong while loading recent trips.");
  }
});

// Delete all recent trip history
router.post("/delete-history", async (req, res) => {
  try {
    await Trip.deleteMany({});
    res.redirect("/recent-trips");
  } catch (error) {
    console.error("Error deleting trip history:", error);
    res.status(500).send("Something went wrong while deleting trip history.");
  }
});

// Helper function: get driving time from OpenRouteService
async function getDrivingTime(origin, destination) {
  try {
    if (!process.env.ORS_API_KEY) {
      return "API key missing";
    }

    const originCoords = await getCoordinates(origin);
    const destinationCoords = await getCoordinates(destination);

    const response = await axios.post(
      "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
      {
        coordinates: [
          originCoords,
          destinationCoords
        ]
      },
      {
        headers: {
          Authorization: process.env.ORS_API_KEY,
          "Content-Type": "application/json"
        }
      }
    );

    const durationInSeconds =
      response.data.features[0].properties.summary.duration;

    return formatDuration(durationInSeconds);

  } catch (error) {
    console.error("Driving time API error:", error.response?.data || error.message);
    return "Driving time unavailable";
  }
}

// Helper function: convert address into longitude/latitude coordinates
async function getCoordinates(address) {
  const response = await axios.get(
    "https://api.openrouteservice.org/geocode/search",
    {
      params: {
        api_key: process.env.ORS_API_KEY,
        text: address,
        size: 1
      }
    }
  );

  if (!response.data.features || response.data.features.length === 0) {
    throw new Error("Could not find coordinates for " + address);
  }

  // OpenRouteService uses [longitude, latitude]
  return response.data.features[0].geometry.coordinates;
}

// Helper function: format seconds into hours/minutes
function formatDuration(seconds) {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} minutes`;
  }

  if (minutes === 0) {
    return `${hours} hours`;
  }

  return `${hours} hours ${minutes} minutes`;
}

module.exports = router;