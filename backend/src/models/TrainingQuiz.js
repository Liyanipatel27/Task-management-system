const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TrainingQuiz = sequelize.define('TrainingQuiz', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    moduleId: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false },
    passPercentage: { type: DataTypes.FLOAT, defaultValue: 80.0 },
    displayQuestionCount: { type: DataTypes.INTEGER, defaultValue: 5 }
}, {
    tableName: 'training_quizzes',
    timestamps: true
});

module.exports = TrainingQuiz;
