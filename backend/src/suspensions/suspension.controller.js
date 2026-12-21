const suspensionService = require('./suspension.service');

// GET /suspensions/me  -> { suspensions: [{ suspension_id, scope, community_id, community_name, suspension_type, end_date }] }
// the logged in user's suspensions that are still running, so the frontend can show a notice
const listMine = async (req, res) => {
  try {
    const suspensions = await suspensionService.listActiveSuspensions(req.session.userId);
    res.status(200).json({ suspensions });
  } catch (err) {
    console.error('Error loading suspensions:', err);
    res.status(500).json({ error: 'Could not load suspensions' });
  }
};

module.exports = { listMine };
