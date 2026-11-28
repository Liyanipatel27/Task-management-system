const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TrainingQuestion = sequelize.define('TrainingQuestion', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    quizId: { type: DataTypes.INTEGER, allowNull: false },
    question: { type: DataTypes.TEXT, allowNull: false },
    options: { type: DataTypes.JSON, allowNull: false }, // Array of strings
    correctOptionIndex: { type: DataTypes.INTEGER, allowNull: false }
}, {
    tableName: 'training_questions',
    timestamps: true
});

module.exports = TrainingQuestion;
