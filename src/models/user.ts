import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface UserAttributes {
  id: number;
  email: string;
  password: string;
  paypalSubscriptionId: string | null;
  subscriptionStatus: 'active' | 'inactive' | 'cancelled' | 'pending';
  subscriptionExpiresAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'paypalSubscriptionId' | 'subscriptionStatus' | 'subscriptionExpiresAt'> {}

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  declare id: number;
  declare email: string;
  declare password: string;
  declare paypalSubscriptionId: string | null;
  declare subscriptionStatus: 'active' | 'inactive' | 'cancelled' | 'pending';
  declare subscriptionExpiresAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    paypalSubscriptionId: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    subscriptionStatus: {
      type: DataTypes.ENUM('active', 'inactive', 'cancelled', 'pending'),
      defaultValue: 'inactive',
    },
    subscriptionExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
  }
);