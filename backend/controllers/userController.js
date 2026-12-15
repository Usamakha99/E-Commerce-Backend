const db = require("../config/db");
const bcrypt = require("bcrypt");
const { isStaff, createSession, rotateSession, sendSession, revokeSession, refreshCookie } = require("../services/authSessions");
const { imageUpload } = require("../middleware/imageUpload");

const User = db.User;
const UserProfile = db.UserProfile;

const uploadProfilePicture = imageUpload({ subdirectory: "profiles" }).single("profilePicture");

// ====================== LOGIN ======================
const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password) > 72) {
      return res.status(401).json({ success: false, error: "Invalid email or password" });
    }
    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password" 
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false,
        error: "Invalid email or password" 
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        error: "Account approval is required before logging in"
      });
    }

    const tokens = await createSession(user);

    const userWithProfile = await User.findByPk(user.id, {
      attributes: { exclude: ["password"] },
      include: [{
        model: UserProfile,
        as: 'profile'
      }]
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: userWithProfile,
        ...sendSession(req, res, tokens)
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
};

// ====================== GET PROFILE ======================
const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const userWithProfile = await User.findByPk(userId, {
      attributes: { exclude: ["password"] },
      include: [{
        model: UserProfile,
        as: 'profile'
      }]
    });

    if (!userWithProfile) {
      return res.status(404).json({ 
        success: false,
        error: "User not found" 
      });
    }

    res.json({
      success: true,
      data: userWithProfile
    });
  } catch (err) {
    console.error("Error getting profile:", err);
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
};

// ====================== UPDATE PROFILE ======================
const updateProfile = async (req, res) => {
  try {
    uploadProfilePicture(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          error: err.message
        });
      }

      const userId = req.user.id;
      const {
        phone,
        age,
        country,
        city,
        address,
        postalCode,
        dateOfBirth,
        gender
      } = req.body;

      try {
        let userProfile = await UserProfile.findOne({ where: { userId } });

        const updateData = {};
        if (phone !== undefined) updateData.phone = phone;
        if (age !== undefined) updateData.age = age;
        if (country !== undefined) updateData.country = country;
        if (city !== undefined) updateData.city = city;
        if (address !== undefined) updateData.address = address;
        if (postalCode !== undefined) updateData.postalCode = postalCode;
        if (dateOfBirth !== undefined) updateData.dateOfBirth = dateOfBirth;
        if (gender !== undefined) updateData.gender = gender;

        if (req.file) {
          updateData.profilePicture = req.file.filename;
        }

        if (userProfile) {
          await userProfile.update(updateData);
        } else {
          updateData.userId = userId;
          userProfile = await UserProfile.create(updateData);
        }

        const updatedProfile = await UserProfile.findOne({
          where: { userId },
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'name', 'email', 'role', 'isVerified']
          }]
        });

        res.json({
          success: true,
          message: "Profile updated successfully",
          data: updatedProfile
        });

      } catch (error) {
        console.error("Error updating profile:", error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });
  } catch (error) {
    console.error("Error in updateProfile:", error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// ====================== GET USER ORDERS ======================
const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { userId };
    if (status) whereClause.status = status;

    const { count, rows: orders } = await db.Order.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: db.OrderItem,
          as: 'items',
          include: [{
            model: db.Product,
            as: 'product',
            attributes: ['id', 'title', 'sku', 'mainImage']
          }]
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      distinct: true
    });

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// ====================== UPDATE USER ======================
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;

    if (req.user.id != id && !isStaff(req.user)) {
      return res.status(403).json({
        success: false,
        error: "You can only update your own profile"
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        error: "User not found" 
      });
    }

    if (name || email) {
      const conflictUser = await User.findOne({
        where: {
          [db.Sequelize.Op.or]: [
            name ? { name } : {},
            email ? { email } : {},
          ],
          id: { [db.Sequelize.Op.ne]: id },
        },
      });
      if (conflictUser) {
        return res.status(400).json({
          success: false,
          error: "Another user with this name or email already exists",
        });
      }
    }

    await user.update({
      name: name ?? user.name,
      email: email ?? user.email,
    });

    const updatedUser = await User.findByPk(id, {
      attributes: { exclude: ["password"] },
      include: [{
        model: UserProfile,
        as: 'profile'
      }]
    });

    res.json({
      success: true,
      message: "User updated successfully",
      data: updatedUser
    });

  } catch (err) {
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
};

// ====================== DELETE USER ======================
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (req.user.id != id && !isStaff(req.user)) {
      return res.status(403).json({
        success: false,
        error: "You can only delete your own account"
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        error: "User not found" 
      });
    }

    await user.destroy();
    res.json({ 
      success: true,
      message: "User deleted successfully" 
    });

  } catch (err) {
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
};

// ====================== SESSION ======================
const refreshToken = async (req, res) => {
  const browser = req.get("x-crm-session") === "browser";
  const token = browser ? req.cookies?.[refreshCookie] : req.body?.token;
  const result = await rotateSession(token);
  if (!result) return res.status(401).json({ success: false, error: "Invalid or expired session" });
  return res.json({ success: true, data: sendSession(req, res, result) });
};

const logout = async (req, res) => {
  await revokeSession(req, res);
  return res.json({ success: true, message: "Logout successful" });
};

module.exports = {
  login,
  getProfile,
  updateProfile,
  getUserOrders,
  updateUser,
  deleteUser,
  refreshToken,
  logout,
};
