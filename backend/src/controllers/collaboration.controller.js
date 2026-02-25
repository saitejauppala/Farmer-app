const asyncHandler = require('../utils/asyncHandler');
const CollaborationService = require('../services/collaboration.service');

const getMyCollaboration = asyncHandler(async (req, res) => {
  const data = await CollaborationService.getMyCollaborationContext(req.user._id);

  res.status(200).json({
    data,
  });
});

const sendInvite = asyncHandler(async (req, res) => {
  const invite = await CollaborationService.sendInvite(req.user._id, req.body.inviteeUid);

  res.status(201).json({
    message: 'Collaboration invite sent',
    invite,
  });
});

const respondInvite = asyncHandler(async (req, res) => {
  const { invite, team } = await CollaborationService.respondInvite(
    req.params.id,
    req.user._id,
    req.body.action
  );

  const messageByAction = {
    accept: 'Invite accepted successfully',
    reject: 'Invite rejected successfully',
  };

  res.status(200).json({
    message: messageByAction[req.body.action] || 'Invite updated successfully',
    invite,
    team,
  });
});

module.exports = {
  getMyCollaboration,
  sendInvite,
  respondInvite,
};
