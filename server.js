const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 8000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'pranayadabbeta1803@gmail.com', // Your Gmail
        pass: 'gklf dhue csnt dohi' // Your app password
    }
});

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://pranayadabbeta1803_db_user:pranaya1803@team-assignment.9uir1sa.mongodb.net/team-assignment-tool?retryWrites=true&w=majority&appName=team-assignment';
let db;

// Connect to MongoDB
MongoClient.connect(MONGODB_URI, { useUnifiedTopology: true })
    .then(client => {
        console.log('Connected to MongoDB');
        db = client.db();
    })
    .catch(error => {
        console.error('MongoDB connection error:', error);
        process.exit(1);
    });

// ============= USER ROUTES =============

// Save user role
app.post('/api/users/:uid/role', async (req, res) => {
    try {
        const { uid } = req.params;
        const { email, displayName, role } = req.body;

        const result = await db.collection('users').updateOne(
            { uid },
            {
                $set: {
                    email,
                    displayName,
                    role,
                    updatedAt: new Date()
                },
                $setOnInsert: {
                    createdAt: new Date()
                }
            },
            { upsert: true }
        );

        res.json({ success: true, message: 'Role saved successfully' });
    } catch (error) {
        console.error('Error saving user role:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get user by UID
app.get('/api/users/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        const user = await db.collection('users').findOne({ uid });
        
        if (user) {
            res.json({ success: true, user });
        } else {
            res.status(404).json({ success: false, message: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============= TOURNAMENT ROUTES =============

// Create tournament
app.post('/api/tournaments', async (req, res) => {
    try {
        const { name, creatorUid, teams, description } = req.body;

        const tournament = {
            name,
            creatorUid,
            teams: teams || [],
            matches: [],
            description: description || '',
            status: 'active',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await db.collection('tournaments').insertOne(tournament);
        tournament._id = result.insertedId;

        res.json({ success: true, tournament });
    } catch (error) {
        console.error('Error creating tournament:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get all tournaments for a user
app.get('/api/tournaments/user/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        const tournaments = await db.collection('tournaments')
            .find({ creatorUid: uid })
            .sort({ createdAt: -1 })
            .toArray();

        res.json({ success: true, tournaments });
    } catch (error) {
        console.error('Error fetching tournaments:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get single tournament
app.get('/api/tournaments/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const tournament = await db.collection('tournaments').findOne({ _id: new ObjectId(id) });

        if (tournament) {
            res.json({ success: true, tournament });
        } else {
            res.status(404).json({ success: false, message: 'Tournament not found' });
        }
    } catch (error) {
        console.error('Error fetching tournament:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update tournament
app.put('/api/tournaments/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        delete updates._id; // Don't update _id

        const result = await db.collection('tournaments').updateOne(
            { _id: new ObjectId(id) },
            { $set: { ...updates, updatedAt: new Date() } }
        );

        if (result.matchedCount > 0) {
            res.json({ success: true, message: 'Tournament updated' });
        } else {
            res.status(404).json({ success: false, message: 'Tournament not found' });
        }
    } catch (error) {
        console.error('Error updating tournament:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete tournament
app.delete('/api/tournaments/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.collection('tournaments').deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount > 0) {
            res.json({ success: true, message: 'Tournament deleted' });
        } else {
            res.status(404).json({ success: false, message: 'Tournament not found' });
        }
    } catch (error) {
        console.error('Error deleting tournament:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============= MATCH ROUTES =============

// Create match
app.post('/api/matches', async (req, res) => {
    try {
        const { tournamentId, name, teams, invigilatorEmail } = req.body;

        const match = {
            tournamentId,
            name,
            teams: teams || [],
            invigilatorEmail: invigilatorEmail || null,
            invigilatorUid: null,
            scores: {},
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await db.collection('matches').insertOne(match);
        match._id = result.insertedId;

        // Add match to tournament
        await db.collection('tournaments').updateOne(
            { _id: new ObjectId(tournamentId) },
            { $push: { matches: result.insertedId } }
        );

        res.json({ success: true, match });
    } catch (error) {
        console.error('Error creating match:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get matches for invigilator by UID
app.get('/api/matches/invigilator/:uid', async (req, res) => {
    try {
        const { uid } = req.params;
        const user = await db.collection('users').findOne({ uid });
        
        if (!user) {
            return res.json({ success: true, matches: [] }); // Return empty array if user not found yet
        }

        const matches = await db.collection('matches')
            .find({ invigilatorEmail: user.email })
            .sort({ createdAt: -1 })
            .toArray();

        res.json({ success: true, matches });
    } catch (error) {
        console.error('Error fetching matches:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get matches for invigilator by email
app.get('/api/matches/invigilator-email/:email', async (req, res) => {
    try {
        const { email } = req.params;
        const decodedEmail = decodeURIComponent(email);
        
        console.log('=== Searching for matches ===');
        console.log('Requested email:', decodedEmail);
        
        // Get all matches to see what's in the database
        const allMatches = await db.collection('matches').find({}).toArray();
        console.log('Total matches in DB:', allMatches.length);
        console.log('Invigilator emails in DB:', allMatches.map(m => m.invigilatorEmail));
        
        const matches = await db.collection('matches')
            .find({ invigilatorEmail: decodedEmail })
            .sort({ createdAt: -1 })
            .toArray();

        console.log('Matches found for', decodedEmail, ':', matches.length);
        res.json({ success: true, matches });
    } catch (error) {
        console.error('Error fetching matches:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get matches for tournament
app.get('/api/matches/tournament/:tournamentId', async (req, res) => {
    try {
        const { tournamentId } = req.params;
        const matches = await db.collection('matches')
            .find({ tournamentId })
            .toArray();

        res.json({ success: true, matches });
    } catch (error) {
        console.error('Error fetching matches:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get single match
app.get('/api/matches/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const match = await db.collection('matches').findOne({ _id: new ObjectId(id) });

        if (match) {
            res.json({ success: true, match });
        } else {
            res.status(404).json({ success: false, message: 'Match not found' });
        }
    } catch (error) {
        console.error('Error fetching match:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update match (for invigilator assignment, etc)
app.put('/api/matches/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        delete updates._id; // Don't update _id

        // Get match details before update
        const match = await db.collection('matches').findOne({ _id: new ObjectId(id) });

        const result = await db.collection('matches').updateOne(
            { _id: new ObjectId(id) },
            { $set: { ...updates, updatedAt: new Date() } }
        );

        if (result.matchedCount > 0) {
            // If invigilator email was updated, send invitation email
            if (updates.invigilatorEmail && updates.invigilatorEmail !== match.invigilatorEmail) {
                await sendInvigilatorEmail(updates.invigilatorEmail, match);
            }
            res.json({ success: true, message: 'Match updated' });
        } else {
            res.status(404).json({ success: false, message: 'Match not found' });
        }
    } catch (error) {
        console.error('Error updating match:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Send invigilator invitation email
async function sendInvigilatorEmail(email, match) {
    const mailOptions = {
        from: 'pranayadabbeta1803@gmail.com',
        to: email,
        subject: `You've been invited to invigilate: ${match.name}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #3498db;">Match Invigilator Invitation</h2>
                <p>Hello,</p>
                <p>You have been invited to invigilate the following match:</p>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="margin-top: 0; color: #34495e;">${match.name}</h3>
                    <p><strong>Number of Teams:</strong> ${match.teams?.length || 0}</p>
                    <p><strong>Total Students:</strong> ${match.teams?.reduce((sum, team) => sum + (team.students?.length || 0), 0) || 0}</p>
                </div>
                
                <h3>What to do next:</h3>
                <ol>
                    <li>Go to the Team Assignment Tool: <a href="http://localhost:8000">http://localhost:8000</a></li>
                    <li>Sign in with this email address (${email})</li>
                    <li>Select "Invigilator" as your role</li>
                    <li>You'll see this match in your "My Assigned Matches" section</li>
                    <li>Click "Enter Scores" to record student scores</li>
                </ol>
                
                <p style="margin-top: 30px; color: #7f8c8d; font-size: 0.9rem;">
                    This is an automated message from the Team Assignment Tool.
                </p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Invitation email sent to ${email}`);
    } catch (error) {
        console.error('Error sending email:', error);
        // Don't throw error - match update should still succeed
    }
}

// Update match scores
app.put('/api/matches/:id/scores', async (req, res) => {
    try {
        const { id } = req.params;
        const { scores } = req.body;

        const result = await db.collection('matches').updateOne(
            { _id: new ObjectId(id) },
            { 
                $set: { 
                    scores,
                    status: 'completed',
                    updatedAt: new Date() 
                } 
            }
        );

        if (result.matchedCount > 0) {
            res.json({ success: true, message: 'Scores updated' });
        } else {
            res.status(404).json({ success: false, message: 'Match not found' });
        }
    } catch (error) {
        console.error('Error updating scores:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// Debug: Get all matches with invigilator emails
app.get('/api/debug/matches', async (req, res) => {
    try {
        const matches = await db.collection('matches').find({}).toArray();
        const summary = matches.map(m => ({
            id: m._id,
            name: m.name,
            invigilatorEmail: m.invigilatorEmail,
            hasInvigilator: !!m.invigilatorEmail
        }));
        res.json({ success: true, count: matches.length, summary, fullMatches: matches });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
});
