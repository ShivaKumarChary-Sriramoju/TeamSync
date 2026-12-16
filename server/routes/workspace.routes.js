import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/async.middleware.js';
import { requireWorkspaceRole } from '../middleware/rbac.middleware.js';
import { listWorkspaces, createWorkspace, getWorkspace, deleteWorkspace } from '../controllers/workspace.controller.js';
import { inviteMember, updateRole, removeMember } from '../controllers/workspace-members.controller.js';
import { listBoards, createBoard, deleteBoard } from '../controllers/board.controller.js';
import { listTasks, createTask, moveTask, editTask, deleteTask } from '../controllers/task.controller.js';
import { listComments, addComment } from '../controllers/comment.controller.js';
import { listMessages, createMessage, markChatRead } from '../controllers/message.controller.js';

const router = express.Router();
router.use(protect);

router.get('/', asyncHandler(listWorkspaces));
router.post('/', asyncHandler(createWorkspace));

router.get('/:id', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(getWorkspace));
router.delete('/:id', requireWorkspaceRole(['admin']), asyncHandler(deleteWorkspace));

router.post('/:id/invite', requireWorkspaceRole(['admin']), asyncHandler(inviteMember));
router.patch('/:id/members/:uid', requireWorkspaceRole(['admin']), asyncHandler(updateRole));
router.delete('/:id/members/:uid', requireWorkspaceRole(['admin']), asyncHandler(removeMember));

router.get('/:id/boards', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(listBoards));
router.post('/:id/boards', requireWorkspaceRole(['admin', 'manager']), asyncHandler(createBoard));
router.delete('/:id/boards/:boardId', requireWorkspaceRole(['admin', 'manager']), asyncHandler(deleteBoard));

router.get('/:id/boards/:boardId/tasks', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(listTasks));
router.post('/:id/boards/:boardId/tasks', requireWorkspaceRole(['admin', 'manager']), asyncHandler(createTask));
router.patch('/:id/boards/:boardId/tasks/:taskId/move', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(moveTask));
router.patch('/:id/boards/:boardId/tasks/:taskId', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(editTask));
router.delete('/:id/boards/:boardId/tasks/:taskId', requireWorkspaceRole(['admin', 'manager']), asyncHandler(deleteTask));

router.get('/:id/boards/:boardId/tasks/:taskId/comments', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(listComments));
router.post('/:id/boards/:boardId/tasks/:taskId/comments', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(addComment));

router.get('/:id/messages', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(listMessages));
router.post('/:id/messages', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(createMessage));
router.post('/:id/chat/read', requireWorkspaceRole(['admin', 'manager', 'member']), asyncHandler(markChatRead));

export default router;
