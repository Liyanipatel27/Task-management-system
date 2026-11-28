const { 
    TrainingModule, TrainingMaterial, TrainingQuiz, 
    TrainingQuestion, TrainingProgress, MaterialProgress, User 
} = require('../models');

// ==== ADMIN / MANAGER CONTROLLERS ====

exports.createModule = async (req, res) => {
    try {
        const { title, description, sequenceOrder } = req.body;
        const userId = req.user.userId || req.user.id;
        const module = await TrainingModule.create({
            title, description, sequenceOrder, createdBy: userId
        });
        res.status(201).json(module);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getModules = async (req, res) => {
    try {
        const modules = await TrainingModule.findAll({
            order: [['sequenceOrder', 'ASC']],
            include: [{ model: TrainingQuiz, as: 'quiz' }]
        });
        res.json(modules);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getModuleDetails = async (req, res) => {
    try {
        const mod = await TrainingModule.findByPk(req.params.id, {
            include: [
                { model: TrainingMaterial, as: 'materials', order: [['orderIndex', 'ASC']] },
                { 
                    model: TrainingQuiz, as: 'quiz', 
                    include: [{ model: TrainingQuestion, as: 'questions' }] 
                }
            ]
        });
        if (!mod) return res.status(404).json({ error: 'Module not found' });
        
        let modData = mod.toJSON();
        
        // If employee, fetch their material progress to determine if quiz can be unlocked
        const userId = req.user?.userId || req.user?.id;
        if (userId) {
            const MaterialProgress = require('../models').MaterialProgress;
            const TrainingProgress = require('../models').TrainingProgress;
            
            const [myProgress, modProgress] = await Promise.all([
                MaterialProgress.findAll({ where: { userId, materialId: modData.materials.map(m => m.id) } }),
                TrainingProgress.findOne({ where: { userId, moduleId: mod.id } })
            ]);

            const progMap = {};
            myProgress.forEach(p => progMap[p.materialId] = p);
            
            modData.materials = modData.materials.map(m => ({
                ...m,
                isCompleted: progMap[m.id]?.isCompleted || false
            }));
            
            modData.progress = modProgress ? modProgress.toJSON() : null;
        }

        res.json(modData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.updateModule = async (req, res) => {
    try {
        await TrainingModule.update(req.body, { where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteModule = async (req, res) => {
    try {
        const { TrainingMaterial, TrainingQuiz, TrainingQuestion, TrainingProgress, MaterialProgress } = require('../models');
        const moduleId = req.params.id;

        // Manually cascade deletes to avoid constraint errors
        await TrainingProgress.destroy({ where: { moduleId } });
        
        const materials = await TrainingMaterial.findAll({ where: { moduleId } });
        for (const mat of materials) {
            await MaterialProgress.destroy({ where: { materialId: mat.id } });
        }
        await TrainingMaterial.destroy({ where: { moduleId } });

        const quiz = await TrainingQuiz.findOne({ where: { moduleId } });
        if (quiz) {
            await TrainingQuestion.destroy({ where: { quizId: quiz.id } });
            await quiz.destroy();
        }

        await TrainingModule.destroy({ where: { id: moduleId } });
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.uploadMaterial = async (req, res) => {
    try {
        const { moduleId, title, type, minReadTimeSeconds, orderIndex } = req.body;
        if (!req.file) return res.status(400).json({ error: 'File is required' });
        const fileUrl = `/uploads/training/${req.file.filename}`;
        
        const material = await TrainingMaterial.create({
            moduleId, title, type, fileUrl, 
            minReadTimeSeconds: minReadTimeSeconds || 0, 
            orderIndex: orderIndex || 0
        });
        res.status(201).json(material);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteMaterial = async (req, res) => {
    try {
        await TrainingMaterial.destroy({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createQuiz = async (req, res) => {
    try {
        const { moduleId, title, passPercentage, displayQuestionCount } = req.body;
        // Check if one exists, if so update it, else create
        let quiz = await TrainingQuiz.findOne({ where: { moduleId } });
        if (quiz) {
            quiz = await quiz.update({ title, passPercentage, displayQuestionCount });
        } else {
            quiz = await TrainingQuiz.create({ moduleId, title, passPercentage, displayQuestionCount });
        }
        res.status(201).json(quiz);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.addQuestion = async (req, res) => {
    try {
        const { quizId, question, options, correctOptionIndex } = req.body;
        const q = await TrainingQuestion.create({ 
            quizId, question, 
            options: typeof options === 'string' ? JSON.parse(options) : options, 
            correctOptionIndex 
        });
        res.status(201).json(q);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteQuestion = async (req, res) => {
    try {
        await TrainingQuestion.destroy({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==== EMPLOYEE CONTROLLERS ====

exports.getMyProgress = async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        const modules = await TrainingModule.findAll({
            where: { isActive: true },
            order: [['sequenceOrder', 'ASC']],
            include: [
                { model: TrainingQuiz, as: 'quiz' } // needed to know if quiz exists
            ]
        });
        const progresses = await TrainingProgress.findAll({ where: { userId } });
        const progMap = {};
        progresses.forEach(p => progMap[p.moduleId] = p);

        // Determine unlocked states
        let prevCompleted = true; // First module is naturally unlocked if previous (nothing) is completed

        const combined = modules.map(mod => {
            let pRecord = progMap[mod.id];
            let isCompleted = pRecord?.status === 'COMPLETED';
            let isUnlocked = pRecord?.status === 'UNLOCKED' || prevCompleted || isCompleted;
            
            // Auto lock if neither condition is met
            let status = isCompleted ? 'COMPLETED' : (isUnlocked ? 'UNLOCKED' : 'LOCKED');

            prevCompleted = isCompleted; // cascade down the sequence

            return {
                ...mod.toJSON(),
                progress: pRecord ? pRecord.toJSON() : { status: status, highestScore: 0 }
            };
        });

        res.json(combined);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.markMaterialComplete = async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        const materialId = req.params.id;
        const { watchTimeSeconds } = req.body;
        let prog = await MaterialProgress.findOne({ where: { userId, materialId } });
        if (prog) {
            prog.isCompleted = true;
            if(watchTimeSeconds) prog.watchTimeSeconds = watchTimeSeconds;
            await prog.save();
        } else {
            prog = await MaterialProgress.create({
                userId, materialId, isCompleted: true, watchTimeSeconds: watchTimeSeconds || 0
            });
        }
        res.json(prog);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getQuizAttempt = async (req, res) => {
    try {
        const moduleId = req.params.moduleId;
        const quiz = await TrainingQuiz.findOne({ 
            where: { moduleId },
            include: [{ model: TrainingQuestion, as: 'questions' }]
        });
        if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
        
        let pool = quiz.questions;
        // Shuffle using simple method
        pool = pool.sort(() => 0.5 - Math.random());
        // Select limited number
        const limit = quiz.displayQuestionCount || pool.length;
        const selected = pool.slice(0, limit).map(q => ({
            id: q.id,
            question: q.question,
            options: q.options
            // Explicitly do NOT send correctOptionIndex to frontend
        }));

        res.json({
            quiz: { id: quiz.id, title: quiz.title, passPercentage: quiz.passPercentage },
            questions: selected
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.submitQuizAttempt = async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        const { moduleId } = req.params;
        const { answers } = req.body; // array of { questionId: ID, selectedOptionIndex: INT }
        
        const quiz = await TrainingQuiz.findOne({ 
            where: { moduleId },
            include: [{ model: TrainingQuestion, as: 'questions' }]
        });
        if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

        let correct = 0;
        const total = answers.length;

        // Grade
        const questionsMap = {};
        quiz.questions.forEach(q => questionsMap[q.id] = q.correctOptionIndex);

        answers.forEach(ans => {
            if (questionsMap[ans.questionId] !== undefined && questionsMap[ans.questionId] === ans.selectedOptionIndex) {
                correct++;
            }
        });

        const scorePercentage = total > 0 ? (correct / total) * 100 : 0;
        const passed = scorePercentage >= quiz.passPercentage;

        // Update Progress
        let prog = await TrainingProgress.findOne({ where: { userId, moduleId } });
        if (!prog) {
            prog = await TrainingProgress.create({ userId, moduleId });
        }
        
        if (scorePercentage > prog.highestScore) prog.highestScore = scorePercentage;
        
        if (passed) {
            prog.status = 'COMPLETED';
        } else if (prog.status !== 'COMPLETED') {
            prog.status = 'UNLOCKED'; // they can retry
        }
        await prog.save();

        res.json({ passed, scorePercentage, correct, total });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
