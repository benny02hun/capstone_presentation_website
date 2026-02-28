const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'responses.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Serve paper_draft.pdf from parent directory
app.get('/paper_draft.pdf', (req, res) => {
  const pdfPath = path.join(__dirname, '..', 'paper_draft.pdf');
  if (fs.existsSync(pdfPath)) {
    res.sendFile(pdfPath);
  } else {
    res.status(404).send('Paper not found');
  }
});

// Helper: read data
function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return {
      q1: { biological: 0, 'life-event': 0, cumulative: 0, 'no-idea': 0 },
      q2: {
        sleep: { reduced: 0, increased: 0 },
        activity: { increased: 0, decreased: 0 },
        heartrate: { increased: 0, decreased: 0 }
      }
    };
  }
}

// Helper: write data
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// GET /api/survey/results — return aggregated results
app.get('/api/survey/results', (req, res) => {
  const data = readData();
  res.json(data);
});

// POST /api/survey/submit — submit a survey answer
app.post('/api/survey/submit', (req, res) => {
  const { question, answer } = req.body;
  const data = readData();

  if (question === 'q1' && data.q1.hasOwnProperty(answer)) {
    data.q1[answer]++;
  } else if (question === 'q2' && typeof answer === 'object') {
    for (const [key, val] of Object.entries(answer)) {
      if (data.q2[key] && data.q2[key].hasOwnProperty(val)) {
        data.q2[key][val]++;
      }
    }
  } else {
    return res.status(400).json({ error: 'Invalid submission' });
  }

  writeData(data);
  res.json(data);
});

// Fallback: serve index.html for SPA routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  Depression: Reinvestigated`);
  console.log(`  Server running at http://localhost:${PORT}\n`);
});
