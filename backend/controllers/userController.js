const userModel = require('../models/userModel');
const favoriteModel = require('../models/favoriteModel');
const playlistModel = require('../models/playlistModel');
const songModel = require('../models/songModel');
const listeningHistoryModel = require('../models/listeningHistoryModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { OAuth2Client } = require('google-auth-library');

const buildAuthUserPayload = (user) => ({
  id: user._id,
  name: user.username,
  username: user.username,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  isPremium: Boolean(user.isPremium || user.role === 'vip'),
  premiumExpiresAt: user.premiumExpiresAt,
  hasPassword: user.hasPassword !== false,
  authProvider: user.authProvider || 'local'
});

const signAuthToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'webnhac_secret_key_2026_super_secure_token',
    { expiresIn: '7d' }
  );

const createSmtpTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: String(SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
};

// Đăng ký tài khoản mới
const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const name = username || req.body.name;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ tên người dùng, email và mật khẩu' });
    }

    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email này đã được sử dụng' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const newId = `user_${Date.now()}`;

    const newUser = new userModel({
      _id: newId,
      username: name,
      email,
      passwordHash,
      role: 'user',
      status: 'active'
    });

    await newUser.save();

    const token = signAuthToken(newUser);

    res.status(201).json({
      message: 'Đăng ký thành công',
      token,
      user: buildAuthUserPayload(newUser)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Đăng nhập
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu' });
    }

    const user = await userModel.findOne({
      $or: [{ email: email.toLowerCase() }, { username: email }]
    });

    if (!user) {
      return res.status(400).json({ message: 'Tài khoản không tồn tại' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Mật khẩu không chính xác' });
    }

    const token = signAuthToken(user);

    res.json({
      message: 'Đăng nhập thành công',
      token,
      user: buildAuthUserPayload(user)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Đăng nhập bằng Google OAuth2
const googleLogin = async (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ message: 'Đăng nhập Google chưa được cấu hình trên máy chủ' });
    }

    const credential = String(req.body.credential || '').trim();
    if (!credential) {
      return res.status(400).json({ message: 'Thiếu mã xác thực Google (credential)' });
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId
    });
    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({ message: 'Tài khoản Google chưa xác minh email' });
    }

    const normalizedEmail = payload.email.toLowerCase().trim();
    let user = await userModel.findOne({
      $or: [{ googleId: payload.sub }, { email: normalizedEmail }]
    });

    if (user) {
      let dirty = false;
      if (!user.googleId) {
        user.googleId = payload.sub;
        dirty = true;
      }
      if (user.authProvider === 'local') {
        user.authProvider = 'local+google';
        dirty = true;
      }
      if ((!user.avatar || user.avatar.includes('unsplash.com')) && payload.picture) {
        user.avatar = payload.picture;
        dirty = true;
      }
      if (dirty) {
        await user.save();
      }
    } else {
      const randomPassword = crypto.randomBytes(24).toString('hex');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(randomPassword, salt);

      user = await userModel.create({
        _id: `user_${Date.now()}`,
        username: payload.name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        passwordHash,
        avatar: payload.picture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        role: 'user',
        authProvider: 'google',
        googleId: payload.sub,
        hasPassword: false,
        status: 'active'
      });
    }

    const token = signAuthToken(user);
    res.json({
      message: 'Đăng nhập Google thành công',
      token,
      user: buildAuthUserPayload(user)
    });
  } catch (error) {
    console.error('Google Login error:', error);
    res.status(401).json({ message: 'Xác thực Google thất bại hoặc phiên đã hết hạn' });
  }
};

// Quên mật khẩu - Gửi mã OTP 6 số qua Email
const forgotPassword = async (req, res) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({ message: 'Vui lòng nhập email đã đăng ký' });
    }

    const user = await userModel.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản nào khớp với email này' });
    }

    const transporter = createSmtpTransporter();
    if (!transporter) {
      return res.status(503).json({ message: 'Dịch vụ gửi Email (SMTP) chưa được cấu hình trên máy chủ' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    user.resetPasswordTokenHash = otpHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const mailFrom = process.env.MAIL_FROM || process.env.SMTP_USER;
    await transporter.sendMail({
      from: mailFrom,
      to: user.email,
      subject: '[Melodix] Mã OTP đặt lại mật khẩu tài khoản của bạn',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #090d11; color: #f1f5f9; padding: 28px; border-radius: 16px; border: 1px solid #1b2533;">
          <h2 style="color: #0df580; margin-top: 0;">Melodix Audiophile Studio</h2>
          <p>Xin chào <strong>${user.username}</strong>,</p>
          <p>Bạn vừa yêu cầu đặt lại mật khẩu. Vui lòng sử dụng mã xác thực OTP bên dưới (có hiệu lực trong <strong>15 phút</strong>):</p>
          <div style="background: #101720; border: 1px solid #0df580; border-radius: 12px; padding: 18px; text-align: center; margin: 20px 0;">
            <span style="font-size: 30px; font-weight: 900; letter-spacing: 8px; color: #0df580;">${otp}</span>
          </div>
          <p style="font-size: 12px; color: #94a3b8;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
        </div>
      `
    });

    res.json({ message: 'Mã OTP đặt lại mật khẩu đã được gửi tới email của bạn!' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Không thể gửi email đặt lại mật khẩu. Vui lòng kiểm tra lại cấu hình SMTP.' });
  }
};

// Đặt lại mật khẩu bằng OTP
const resetPassword = async (req, res) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();
    const newPassword = String(req.body.newPassword || '');

    if (!normalizedEmail || !otp || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ email, mã OTP và mật khẩu mới' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const user = await userModel.findOne({
      email: normalizedEmail,
      resetPasswordTokenHash: otpHash,
      resetPasswordExpiresAt: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Mã OTP không chính xác hoặc đã hết hạn' });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.hasPassword = true;
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpiresAt = undefined;
    await user.save();

    res.json({ message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bây giờ.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Đổi mật khẩu trong trang Thông tin cá nhân
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const user = await userModel.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    if (user.hasPassword !== false) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Vui lòng nhập mật khẩu hiện tại' });
      }
      const isMatch = await bcrypt.compare(String(currentPassword), user.passwordHash);
      if (!isMatch) {
        return res.status(400).json({ message: 'Mật khẩu hiện tại không chính xác' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(String(newPassword), salt);
    user.hasPassword = true;
    await user.save();

    res.json({
      message: 'Đổi mật khẩu thành công!',
      hasPassword: true
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lấy thông tin cá nhân kèm Favorites và History
const getProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    // Lấy danh sách yêu thích
    const favoritesDocs = await favoriteModel.find({ userId: req.user._id })
      .populate({
        path: 'songId',
        populate: [
          { path: 'artistIds', select: 'name slug avatar' },
          { path: 'genreIds', select: 'name slug' },
          { path: 'albumId', select: 'title' }
        ]
      })
      .sort({ createdAt: -1 });

    const favorites = favoritesDocs.map(f => f.songId).filter(Boolean);
    if (favorites.length) {
      const favoriteSongIds = favorites.map(song => song._id);
      await playlistModel.findOneAndUpdate(
        { userId: req.user._id, name: /^nhạc yêu thích$/i },
        {
          $setOnInsert: {
            _id: `playlist_favorites_${req.user._id}`,
            name: 'Nhạc yêu thích',
            userId: req.user._id,
            description: 'Danh sách những bài hát bạn yêu thích.',
            visibility: 'private'
          },
          $addToSet: { songIds: { $each: favoriteSongIds } }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    // Lấy lịch sử nghe nhạc gần đây
    const historyDocs = await listeningHistoryModel.find({ userId: req.user._id })
      .populate({
        path: 'songId',
        populate: [
          { path: 'artistIds', select: 'name slug avatar' },
          { path: 'genreIds', select: 'name slug' },
          { path: 'albumId', select: 'title' }
        ]
      })
      .sort({ playedAt: -1 })
      .limit(30);

    const history = historyDocs.map(h => ({
      song: h.songId,
      playedAt: h.playedAt,
      progressSeconds: h.progressSeconds,
      completed: h.completed
    })).filter(h => h.song);

    res.json({
      _id: user._id,
      name: user.username,
      username: user.username,
      email: user.email,
      role: user.role,
      isPremium: Boolean(user.isPremium || user.role === 'vip'),
      premiumExpiresAt: user.premiumExpiresAt,
      hasPassword: user.hasPassword !== false,
      authProvider: user.authProvider || 'local',
      avatar: user.avatar,
      favorites,
      history
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Cập nhật thông tin người dùng
const updateProfile = async (req, res) => {
  try {
    const { name, username, avatar } = req.body;
    const updateData = {};
    const updatedName = (name ?? username)?.trim();
    if (updatedName !== undefined) {
      if (!updatedName) {
        return res.status(400).json({ message: 'Tên hiển thị không được để trống' });
      }
      updateData.username = updatedName;
    }
    if (typeof avatar === 'string' && avatar.trim()) updateData.avatar = avatar.trim();
    if (req.file) {
      updateData.avatar = `/uploads/${req.file.filename}`;
    }

    const updatedUser = await userModel.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true }
    ).select('-passwordHash');

    if (!updatedUser) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    res.json({
      _id: updatedUser._id,
      name: updatedUser.username,
      username: updatedUser.username,
      email: updatedUser.email,
      role: updatedUser.role,
      avatar: updatedUser.avatar
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Thêm / Bỏ yêu thích bài hát (Favorites Collection)
const toggleFavoriteSong = async (req, res) => {
  try {
    const { songId, isFavorite: requestedFavoriteState } = req.body;
    if (typeof songId !== 'string' || !songId.trim()) {
      return res.status(400).json({ message: 'Thiếu mã bài hát' });
    }

    const normalizedSongId = songId.trim();
    const songExists = await songModel.exists({ _id: normalizedSongId });
    if (!songExists) {
      return res.status(404).json({ message: 'Không tìm thấy bài hát' });
    }

    const existing = await favoriteModel.findOne({
      userId: req.user._id,
      songId: normalizedSongId
    });
    const isFavorite = typeof requestedFavoriteState === 'boolean'
      ? requestedFavoriteState
      : !existing;

    if (isFavorite) {
      await favoriteModel.findOneAndUpdate(
        { userId: req.user._id, songId: normalizedSongId },
        {
          $setOnInsert: {
            _id: `favorite_${req.user._id}_${normalizedSongId}`,
            createdAt: new Date()
          }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } else {
      await favoriteModel.deleteMany({ userId: req.user._id, songId: normalizedSongId });
    }

    let favoritePlaylist = await playlistModel.findOne({
      userId: req.user._id,
      name: /^nhạc yêu thích$/i
    });
    if (!favoritePlaylist && isFavorite) {
      favoritePlaylist = await playlistModel.create({
        _id: `playlist_favorites_${req.user._id}`,
        name: 'Nhạc yêu thích',
        userId: req.user._id,
        description: 'Danh sách những bài hát bạn yêu thích.',
        visibility: 'private',
        songIds: []
      });
    }

    if (favoritePlaylist) {
      await playlistModel.updateOne(
        { _id: favoritePlaylist._id },
        isFavorite
          ? { $addToSet: { songIds: normalizedSongId } }
          : { $pull: { songIds: normalizedSongId } }
      );
    }

    const allFavs = await favoriteModel.find({ userId: req.user._id }).select('songId').lean();
    res.json({
      message: isFavorite ? 'Đã thêm vào yêu thích' : 'Đã xóa khỏi yêu thích',
      isFavorite,
      favorites: allFavs.map(f => f.songId)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lưu lịch sử nghe nhạc (listening_history Collection)
const addToHistory = async (req, res) => {
  try {
    const { songId, progressSeconds = 0, completed = false } = req.body;
    if (!songId) {
      return res.status(400).json({ message: 'Thiếu mã bài hát' });
    }

    const historyEntry = await listeningHistoryModel.findOneAndUpdate(
      { userId: req.user._id, songId },
      {
        $set: {
          playedAt: new Date(),
          progressSeconds: Math.max(0, Number(progressSeconds) || 0),
          completed: Boolean(completed)
        },
        $setOnInsert: { _id: `history_${req.user._id}_${songId}` }
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    await listeningHistoryModel.deleteMany({
      userId: req.user._id,
      songId,
      _id: { $ne: historyEntry._id }
    });

    res.json({ message: 'Đã lưu lịch sử nghe nhạc' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Admin: Lấy danh sách toàn bộ người dùng
const getAllUsers = async (req, res) => {
  try {
    const users = await userModel.find().select('-passwordHash').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  register,
  login,
  googleLogin,
  forgotPassword,
  resetPassword,
  changePassword,
  getProfile,
  updateProfile,
  toggleFavoriteSong,
  addToHistory,
  getAllUsers
};
