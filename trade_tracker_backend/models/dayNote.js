const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const DayNote = sequelize.define('DayNote', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      unique: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  });

  return DayNote;
};
