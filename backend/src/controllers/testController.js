const getTestMessage = (req, res) => {
    res.json({
        message: "API working successfully"
    });
};

module.exports = {
    getTestMessage
};
