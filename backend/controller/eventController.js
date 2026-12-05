const {
    events,
    createEvent,
    findEventById
} = require('../models/event');
const { findUserById } = require('../models/user');
const { sendRegistrationEmail } = require('../services/emailService');

const validDate = (date) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    return !Number.isNaN(parsedDate.getTime())
        && parsedDate.toISOString().slice(0, 10) === date;
};

const validTime = (time) => (
    typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
);

const publicUser = (id) => {
    const user = findUserById(id);
    return user ? { id: user.id, name: user.name } : null;
};

const publicEvent = (event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    date: event.date,
    time: event.time,
    organizer: publicUser(event.organizerId),
    participants: event.participants.map(publicUser).filter(Boolean),
    createdAt: event.createdAt,
    updatedAt: event.updatedAt
});

const validateEventFields = (fields, { partial = false } = {}) => {
    const allowed = ['title', 'description', 'date', 'time'];
    const keys = Object.keys(fields);

    if (keys.some((key) => !allowed.includes(key)) || (partial && keys.length === 0)) {
        return 'Provide one or more valid event fields: title, description, date, time.';
    }
    if ((!partial || 'title' in fields)
        && (typeof fields.title !== 'string' || !fields.title.trim() || fields.title.trim().length > 120)) {
        return 'Title is required and must be 120 characters or fewer.';
    }
    if ((!partial || 'description' in fields)
        && (typeof fields.description !== 'string' || !fields.description.trim() || fields.description.trim().length > 5000)) {
        return 'Description is required and must be 5000 characters or fewer.';
    }
    if ((!partial || 'date' in fields) && !validDate(fields.date)) {
        return 'Date must be a valid date in YYYY-MM-DD format.';
    }
    if ((!partial || 'time' in fields) && !validTime(fields.time)) {
        return 'Time must be in 24-hour HH:mm format.';
    }

    return null;
};

const create = (req, res) => {
    const fields = req.body || {};
    const validationError = validateEventFields(fields);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const event = createEvent({
        title: fields.title.trim(),
        description: fields.description.trim(),
        date: fields.date,
        time: fields.time,
        organizerId: req.user.id
    });

    return res.status(201).json({ event: publicEvent(event) });
};

const list = (req, res) => res.json({ events: events.map(publicEvent) });

const getById = (req, res) => {
    const event = findEventById(req.params.id);
    if (!event) {
        return res.status(404).json({ message: 'Event not found.' });
    }

    return res.json({ event: publicEvent(event) });
};

const listManaged = (req, res) => {
    const managedEvents = events.filter((event) => event.organizerId === req.user.id);
    return res.json({ events: managedEvents.map(publicEvent) });
};

const update = (req, res) => {
    const event = findEventById(req.params.id);
    if (!event) {
        return res.status(404).json({ message: 'Event not found.' });
    }
    if (event.organizerId !== req.user.id) {
        return res.status(403).json({ message: 'Only the event organizer can update this event.' });
    }

    const fields = req.body || {};
    const validationError = validateEventFields(fields, { partial: true });
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    for (const [key, value] of Object.entries(fields)) {
        event[key] = typeof value === 'string' && ['title', 'description'].includes(key)
            ? value.trim()
            : value;
    }
    event.updatedAt = new Date().toISOString();
    return res.json({ event: publicEvent(event) });
};

const remove = (req, res) => {
    const eventIndex = events.findIndex((item) => item.id === req.params.id);
    if (eventIndex === -1) {
        return res.status(404).json({ message: 'Event not found.' });
    }
    if (events[eventIndex].organizerId !== req.user.id) {
        return res.status(403).json({ message: 'Only the event organizer can delete this event.' });
    }

    events.splice(eventIndex, 1);
    return res.status(204).send();
};

const register = async (req, res) => {
    const event = findEventById(req.params.id);
    if (!event) {
        return res.status(404).json({ message: 'Event not found.' });
    }
    if (event.organizerId === req.user.id) {
        return res.status(400).json({ message: 'Organizers cannot register for their own event.' });
    }
    if (event.participants.includes(req.user.id)) {
        return res.status(409).json({ message: 'You are already registered for this event.' });
    }

    event.participants.push(req.user.id);
    event.updatedAt = new Date().toISOString();

    let notification;
    try {
        notification = await sendRegistrationEmail({
            attendee: findUserById(req.user.id),
            event
        });
    } catch (error) {
        console.error('Registration email delivery failed:', error);
        notification = { status: 'failed' };
    }

    return res.status(201).json({
        message: 'Registration successful.',
        event: publicEvent(event),
        notification
    });
};

const unregister = (req, res) => {
    const event = findEventById(req.params.id);
    if (!event) {
        return res.status(404).json({ message: 'Event not found.' });
    }

    const participantIndex = event.participants.indexOf(req.user.id);
    if (participantIndex === -1) {
        return res.status(404).json({ message: 'You are not registered for this event.' });
    }

    event.participants.splice(participantIndex, 1);
    event.updatedAt = new Date().toISOString();
    return res.json({ message: 'Event registration cancelled.' });
};

const myRegistrations = (req, res) => {
    const registrations = events
        .filter((event) => event.participants.includes(req.user.id))
        .map(publicEvent);
    return res.json({ events: registrations });
};

module.exports = {
    create,
    list,
    getById,
    listManaged,
    update,
    remove,
    register,
    unregister,
    myRegistrations
};
