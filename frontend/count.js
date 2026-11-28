const fs = require('fs');
const content = fs.readFileSync('./src/pages/TaskDetails.jsx', 'utf8');
const counts = {
  divOpen: (content.match(/<div/g) || []).length,
  divClose: (content.match(/<\/div>/g) || []).length,
  dlOpen: (content.match(/<DashboardLayout/g) || []).length,
  dlClose: (content.match(/<\/DashboardLayout>/g) || []).length
};
console.log(JSON.stringify(counts, null, 2));
