const commentModel = require('../models/commentModel');

const formatComment = (c) => {
  const obj = c.toObject ? c.toObject() : { ...c };
  const populatedUser = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
  const rawUserId = populatedUser ? populatedUser._id : obj.userId;

  obj.authorId = rawUserId;
  obj.user = populatedUser
    ? {
        _id: populatedUser._id,
        name: populatedUser.username || 'Thành viên',
        avatar: populatedUser.avatar,
        isVip: Boolean(populatedUser.isPremium || populatedUser.role === 'vip')
      }
    : { _id: rawUserId || '', name: 'Thành viên', isVip: false };
  obj.likes = Array.isArray(obj.likes) ? obj.likes : [];
  obj.likesCount = obj.likes.length;
  obj.parentId = obj.parentId || null;
  return obj;
};

// Lấy bình luận của 1 bài hát
const getCommentsBySong = async (req, res) => {
  try {
    const comments = await commentModel.find({ songId: req.params.songId, status: { $ne: 'hidden' } })
      .populate('userId', 'username avatar role isPremium')
      .sort({ createdAt: -1 });

    res.json(comments.map(formatComment));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Đăng bình luận hoặc trả lời bình luận
const addComment = async (req, res) => {
  try {
    const { songId, content, parentId } = req.body;
    if (!songId || !content || !String(content).trim()) {
      return res.status(400).json({ message: 'Vui lòng nhập nội dung bình luận' });
    }

    let resolvedParentId = null;
    if (parentId) {
      const parentComment = await commentModel.findById(parentId);
      if (!parentComment) {
        return res.status(404).json({ message: 'Bình luận gốc không tồn tại' });
      }
      // Giữ tối đa 2 cấp (trả lời cấp 2 gắn vào bình luận gốc cấp 1)
      resolvedParentId = parentComment.parentId || parentComment._id;
    }

    const commentId = `comment_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    const newComment = new commentModel({
      _id: commentId,
      userId: req.user._id,
      songId,
      parentId: resolvedParentId,
      content: String(content).trim(),
      likes: [],
      status: 'visible'
    });

    const saved = await newComment.save();
    const populated = await commentModel.findById(saved._id).populate('userId', 'username avatar role isPremium');

    res.status(201).json(formatComment(populated));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Thả tim / Bỏ tim bình luận
const toggleLikeComment = async (req, res) => {
  try {
    const comment = await commentModel.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Không tìm thấy bình luận' });
    }

    const userId = req.user._id.toString();
    const existingLikes = Array.isArray(comment.likes) ? comment.likes.map(String) : [];
    const alreadyLiked = existingLikes.includes(userId);

    const updated = await commentModel.findByIdAndUpdate(
      req.params.id,
      alreadyLiked ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } },
      { new: true }
    );

    const nextLikes = Array.isArray(updated?.likes) ? updated.likes : [];
    res.json({
      _id: req.params.id,
      likes: nextLikes,
      likesCount: nextLikes.length,
      isLiked: !alreadyLiked
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Xóa bình luận (và các phản hồi con nếu có)
const deleteComment = async (req, res) => {
  try {
    const comment = await commentModel.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Không tìm thấy bình luận' });
    }

    if (comment.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Bạn không có quyền xóa bình luận này' });
    }

    await Promise.all([
      commentModel.findByIdAndDelete(req.params.id),
      commentModel.deleteMany({ parentId: req.params.id })
    ]);

    res.json({ message: 'Đã xóa bình luận thành công', deletedId: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCommentsBySong,
  addComment,
  toggleLikeComment,
  deleteComment
};
