import { Router } from 'express';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Comments
 *   description: Comment system and moderation
 */

router.get('/blogs/:id/comments', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    data: { comments: [], pagination: {} },
    message: `Comments for blog ${id} endpoint ready`
  });
});

router.post('/blogs/:id/comments', (req, res) => {
  const { id } = req.params;
  res.status(201).json({
    success: true,
    data: { comment: { id: 'new-comment', blogId: id } },
    message: `Create comment for blog ${id} endpoint ready`
  });
});

router.patch('/:id', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    data: { comment: { id } },
    message: `Update comment ${id} endpoint ready`
  });
});

export default router;