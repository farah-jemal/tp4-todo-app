const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Todo = require('../model/model');
const User = require('../model/user.model');
const {
    isMailerConfigured,
    buildDeadlineEmailHtml,
    sendNotificationEmail
} = require('../services/mailer.service');

async function getAuthenticatedUser(req) {
    const authHeader = req.headers['authorization'] || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = (req.headers['x-auth-token'] || bearerToken || '').toString().trim();
    if (!token) {
        return null;
    }
    return User.findOne({ token });
}

function getEffectiveEmail(user) {
    const custom = (user.notificationPrefs?.notificationEmail || '').trim().toLowerCase();
    if (custom && custom.includes('@')) {
        return custom;
    }
    if (user.login && user.login !== 'mail@gmail.com' && user.login.includes('@')) {
        return user.login;
    }
    return null;
}

function normalizePrefs(user) {
    const raw = user.notificationPrefs || {};
    return {
        emailEnabled: raw.emailEnabled ?? true,
        notify48h: raw.notify48h ?? true,
        notify24h: raw.notify24h ?? true,
        notificationEmail: raw.notificationEmail || ''
    };
}

async function processDeadlinesForUsers(usersList) {
    const now = Date.now();
    let emailsSent = 0;
    let tasksMatched = 0;
    let lastMode = process.env.RESEND_API_KEY ? 'resend' : process.env.BREVO_API_KEY ? 'brevo' : 'preview';

    for (const user of usersList) {
        const prefs = normalizePrefs(user);
        const toEmail = getEffectiveEmail(user);
        if (!prefs.emailEnabled || !toEmail) {
            continue;
        }

        const pendingTodos = await Todo.find({
            userLogin: user.login,
            done: false,
            end_date: { $ne: null }
        });

        const items = [];
        for (const todo of pendingTodos) {
            const endMs = new Date(todo.end_date).getTime();
            if (Number.isNaN(endMs)) {
                continue;
            }
            const hoursLeft = (endMs - now) / (1000 * 60 * 60);

            if (hoursLeft <= 24 && hoursLeft > -48 && !todo.notified24h && prefs.notify24h) {
                items.push({
                    todo,
                    tier: '24h',
                    urgencyLabel: hoursLeft <= 0 ? 'Échéance dépassée' : 'Moins de 24h',
                    badgeColor: '#ef4444'
                });
            } else if (hoursLeft > 24 && hoursLeft <= 48 && !todo.notified48h && prefs.notify48h) {
                items.push({
                    todo,
                    tier: '48h',
                    urgencyLabel: 'Moins de 48h',
                    badgeColor: '#ec4899'
                });
            }
        }

        if (items.length === 0) {
            continue;
        }

        tasksMatched += items.length;
        const subject =
            items.length === 1
                ? `⏰ Rappel (${items[0].urgencyLabel}) : ${items[0].todo.name}`
                : `⏰ ${items.length} tâches approchent de leur deadline`;

        const htmlContent = buildDeadlineEmailHtml({
            recipientName: user.fullName || user.login,
            items,
            badgeLabel: 'Alerte Automatique'
        });

        const result = await sendNotificationEmail({
            toEmail,
            toName: user.fullName || user.login,
            subject,
            htmlContent
        });
        lastMode = result.mode;

        if (result.sent) {
            emailsSent += 1;
            for (const { todo, tier } of items) {
                if (tier === '24h') {
                    todo.notified24h = true;
                    todo.notified48h = true;
                } else {
                    todo.notified48h = true;
                }
                todo.lastNotifiedAt = new Date();
                await todo.save();
            }
        }
    }

    return {
        checkedUsers: usersList.length,
        tasksMatched,
        emailsSent,
        mode: lastMode
    };
}

// Récupérer les préférences de notification de l'utilisateur connecté
router.get('/preferences', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        if (!user) {
            return res.status(401).json({ message: 'Authentication required' });
        }
        res.json({
            prefs: normalizePrefs(user),
            effectiveEmail: getEffectiveEmail(user),
            emailConfigured: isMailerConfigured()
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Mettre à jour les préférences de notification (24h / 48h / email personnalisé)
router.put('/preferences', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        if (!user) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const current = normalizePrefs(user);
        user.notificationPrefs = {
            emailEnabled: req.body.emailEnabled ?? current.emailEnabled,
            notify48h: req.body.notify48h ?? current.notify48h,
            notify24h: req.body.notify24h ?? current.notify24h,
            notificationEmail:
                typeof req.body.notificationEmail === 'string'
                    ? req.body.notificationEmail.trim().toLowerCase()
                    : current.notificationEmail
        };
        await user.save();

        res.json({
            prefs: normalizePrefs(user),
            effectiveEmail: getEffectiveEmail(user),
            emailConfigured: isMailerConfigured()
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Envoyer un e-mail de test immédiat pour démonstration
router.post('/test', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        if (!user) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const toEmail = getEffectiveEmail(user);
        if (!toEmail) {
            return res.status(400).json({
                message: 'Veuillez renseigner une adresse e-mail valide dans les paramètres de notification.'
            });
        }

        const urgentTodo = await Todo.findOne({ userLogin: user.login, done: false }).sort({ end_date: 1 });
        const sampleTodo = urgentTodo || {
            name: 'Démo Rappel Deadline',
            description: 'Exemple de notification automatique envoyée avant la date limite.',
            end_date: new Date(Date.now() + 24 * 60 * 60 * 1000)
        };

        const htmlContent = buildDeadlineEmailHtml({
            recipientName: user.fullName || user.login,
            items: [
                {
                    todo: sampleTodo,
                    urgencyLabel: 'Test Rappel',
                    badgeColor: '#ec4899'
                }
            ],
            badgeLabel: 'Test de Notification'
        });

        const result = await sendNotificationEmail({
            toEmail,
            toName: user.fullName || user.login,
            subject: `🔔 Test Rappel Deadline : ${sampleTodo.name}`,
            htmlContent
        });

        res.json({
            ...result,
            toEmail,
            message: result.sent
                ? `E-mail de test envoyé avec succès à ${toEmail} !`
                : `Aperçu généré pour ${toEmail}. Ajoutez RESEND_API_KEY sur Render pour l'envoi réel.`
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Envoyer un rappel manuel pour une tâche précise
router.post('/send-reminder/:todoId', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        if (!user) {
            return res.status(401).json({ message: 'Authentication required' });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.todoId)) {
            return res.status(404).json({ message: 'Todo not found' });
        }

        const todo = await Todo.findById(req.params.todoId);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        if (todo.userLogin && todo.userLogin !== user.login) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const toEmail = getEffectiveEmail(user);
        if (!toEmail) {
            return res.status(400).json({
                message: 'Ajoutez votre adresse e-mail dans les paramètres pour recevoir les rappels.'
            });
        }

        const hoursLeft = (new Date(todo.end_date).getTime() - Date.now()) / (1000 * 60 * 60);
        const urgencyLabel =
            hoursLeft <= 0 ? 'Échéance dépassée' : hoursLeft <= 24 ? 'Moins de 24h' : 'Rappel Deadline';

        const htmlContent = buildDeadlineEmailHtml({
            recipientName: user.fullName || user.login,
            items: [{ todo, urgencyLabel, badgeColor: '#f43f5e' }],
            badgeLabel: 'Rappel Manuel'
        });

        const result = await sendNotificationEmail({
            toEmail,
            toName: user.fullName || user.login,
            subject: `⏰ Rappel (${urgencyLabel}) : ${todo.name}`,
            htmlContent
        });

        if (result.sent) {
            if (hoursLeft <= 24) {
                todo.notified24h = true;
                todo.notified48h = true;
            } else {
                todo.notified48h = true;
            }
            todo.lastNotifiedAt = new Date();
            await todo.save();
        }

        res.json({
            ...result,
            toEmail,
            todo,
            message: result.sent
                ? `Rappel envoyé à ${toEmail} !`
                : `Mode aperçu (${toEmail}) : configurez RESEND_API_KEY sur Render pour l'envoi réel.`
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Vérifier les deadlines (appelé par GitHub Actions cron avec x-cron-secret, ou par l'utilisateur connecté)
router.post('/check-deadlines', async (req, res) => {
    try {
        const cronSecret = process.env.CRON_SECRET;
        const headerSecret = (req.headers['x-cron-secret'] || '').toString();

        if (cronSecret && headerSecret === cronSecret) {
            const allUsers = await User.find();
            const summary = await processDeadlinesForUsers(allUsers);
            return res.json(summary);
        }

        const user = await getAuthenticatedUser(req);
        if (user) {
            const summary = await processDeadlinesForUsers([user]);
            return res.json(summary);
        }

        return res.status(401).json({ message: 'Invalid cron secret or authentication token' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = {
    router,
    processDeadlinesForUsers
};
