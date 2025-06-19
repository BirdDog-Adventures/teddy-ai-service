const express = require('express');

const app = express();
const PORT = process.env.PORT || 3002;

// In-memory storage for received events
const events = [];

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'event-service',
    timestamp: new Date().toISOString()
  });
});

// Event submission endpoint
app.post('/api/v1/events', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      code: 'AUTHENTICATION_ERROR',
      message: 'Authentication required'
    });
  }
  
  const event = req.body;
  
  // Basic validation
  if (!event || !event.type) {
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Event must have a type'
    });
  }
  
  // Store the event
  const storedEvent = {
    ...event,
    id: `evt_${Math.random().toString(36).substring(2, 15)}`,
    receivedAt: new Date().toISOString()
  };
  
  events.push(storedEvent);
  
  res.status(201).json({
    success: true,
    data: {
      id: storedEvent.id,
      type: storedEvent.type,
      status: 'accepted'
    }
  });
});

// Event batch submission endpoint
app.post('/api/v1/events/batch', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      code: 'AUTHENTICATION_ERROR',
      message: 'Authentication required'
    });
  }
  
  const { events: batchEvents } = req.body;
  
  // Basic validation
  if (!Array.isArray(batchEvents)) {
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Batch events must be an array'
    });
  }
  
  // Process each event
  const results = batchEvents.map(event => {
    if (!event || !event.type) {
      return {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Event must have a type'
      };
    }
    
    // Store the event
    const storedEvent = {
      ...event,
      id: `evt_${Math.random().toString(36).substring(2, 15)}`,
      receivedAt: new Date().toISOString()
    };
    
    events.push(storedEvent);
    
    return {
      success: true,
      data: {
        id: storedEvent.id,
        type: storedEvent.type,
        status: 'accepted'
      }
    };
  });
  
  res.status(200).json({
    success: true,
    data: {
      results
    }
  });
});

// Get events endpoint (for demonstration purposes)
app.get('/api/v1/events', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      code: 'AUTHENTICATION_ERROR',
      message: 'Authentication required'
    });
  }
  
  res.json({
    success: true,
    data: {
      events: events.slice(0, 100), // Return only the first 100 events
      count: events.length
    }
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Mock Event Service running on port ${PORT}`);
});