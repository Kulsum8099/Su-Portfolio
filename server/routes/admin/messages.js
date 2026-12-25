import { Router } from 'express';
import { Message } from '../../models/index.js';
import { bodyOf, findById } from './helpers.js';

export const messagesRouter = Router();
const find = (req) => findById(Message, req.params.id, 'Message');
const json = ({ _id, ...message }) => ({ id: String(_id), ...message });

messagesRouter.get('/', async (req, res) => {
  const messages = await Message.find().sort({ createdAt: -1 }).limit(500).lean();
  res.json({ messages: messages.map(json) });
});

messagesRouter.patch('/:id', async (req, res) => {
  const { _id } = await find(req);
  const body = bodyOf(req);
  const changes = Object.fromEntries(['read', 'archived'].filter((key) => typeof body[key] === 'boolean').map((key) => [key, body[key]]));
  res.json({ message: json(await Message.findByIdAndUpdate(_id, { $set: changes }, { returnDocument: 'after', lean: true })) });
});

messagesRouter.delete('/:id', async (req, res) => {
  await Message.deleteOne({ _id: (await find(req))._id });
  res.status(204).end();
});
