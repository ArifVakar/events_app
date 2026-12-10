import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const LIST_FIELDS = 'name slug category startsAt endsAt mode venue banner status registrationsCount registrationsClosed';

// GET /api/dashboard - everything the organization's home screen needs, in one request
export const getDashboard = asyncHandler(async (req, res) => {
  const organization = req.org._id;
  const now = new Date();

  const [totalEvents, activeEvents, totalRegistrations, upcomingEvents, pastEvents, recentRegistrations] =
    await Promise.all([
      Event.countDocuments({ organization }),
      // "Active" = published, not taken down, and not finished yet
      Event.countDocuments({ organization, status: 'published', takenDown: false, endsAt: { $gte: now } }),
      Registration.countDocuments({ organization }),
      Event.find({ organization, endsAt: { $gte: now } }).sort({ startsAt: 1 }).limit(5).select(LIST_FIELDS),
      Event.find({ organization, endsAt: { $lt: now } }).sort({ startsAt: -1 }).limit(5).select(LIST_FIELDS),
      Registration.find({ organization })
        .sort({ createdAt: -1 })
        .limit(8)
        .select('registrationId name email ticketCategory createdAt event')
        .populate('event', 'name'),
    ]);

  res.json({
    stats: { totalEvents, activeEvents, totalRegistrations },
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  });
});
