
const express = require('express');
const cors = require('cors');
const path = require('path');
const esbuild = require('esbuild');

require('dotenv').config();

const db = require('./config/database');
const apiRoutes = require('./routes');

const app = express();
const projectRoot = path.join(__dirname, '..');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api', apiRoutes);

// Database test route
app.get('/api/db-test', (req, res, next) => {
    db.get('SELECT 1 AS result', [], (err, row) => {
        if (err) {
            err.statusCode = 500;
            return next(err);
        }

        res.json({
            success: true,
            message: 'SakayTime database is connected!',
            databaseTest: row.result
        });
    });
});

// Serve public assets
app.use(
    '/assets',
    express.static(path.join(projectRoot, 'public', 'assets'))
);

app.get('/src/index.css', (req, res) => {
    res.sendFile(path.join(projectRoot, 'src', 'index.css'));
});

app.get('/src/admin/admin.css', (req, res) => {
    res.sendFile(path.join(projectRoot, 'src', 'admin', 'admin.css'));
});

// Main frontend page
app.get('/', (req, res) => {
    res.sendFile(path.join(projectRoot, 'index.html'));
});

// Build and start application
async function startServer() {
    try {
        console.log('Building SakayTime frontend...');

        const result = await esbuild.build({
            entryPoints: [path.join(projectRoot, 'src/index.js')],
            bundle: true,
            write: false,
            outdir: path.join(projectRoot, 'dist'),
            entryNames: '[name]',
            assetNames: 'assets/[name]',
            format: 'esm',
            platform: 'browser',
            target: ['es2020'],
            loader: {
                '.js': 'jsx',
                '.jsx': 'jsx'
            },
        });

        const frontendBundle = result.outputFiles.find(file =>
            file.path.endsWith('.js')
        )?.text;

        const stylesheetBundle = result.outputFiles.find(file =>
            file.path.endsWith('.css')
        )?.text;

        if (!frontendBundle) {
            throw new Error('Frontend JavaScript bundle was not generated.');
        }

        // Serve compiled frontend JavaScript
        app.get('/app.js', (req, res) => {
            res.type('application/javascript');
            res.send(frontendBundle);
        });

        // Serve compiled frontend CSS when present
        if (stylesheetBundle) {
            app.get('/app.css', (req, res) => {
                res.type('text/css');
                res.send(stylesheetBundle);
            });
        }

        // Error handling must come after all application routes
        const notFoundMiddleware = require('./middleware/notFoundMiddleware');
        const errorMiddleware = require('./middleware/errorMiddleware');

        app.use(notFoundMiddleware);
        app.use(errorMiddleware);

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log('SakayTime frontend built successfully!');
            console.log(`SakayTime server running on port ${PORT}`);
        });

    } catch (error) {
        console.error('SakayTime frontend build failed:');
        console.error(error);
        process.exit(1);
    }
}

startServer();
