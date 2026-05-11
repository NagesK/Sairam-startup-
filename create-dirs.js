const fs = require('fs');
const path = require('path');

const basePath = 'c:\\Users\\user\\Desktop\\Startup_dataset\\startup-tracker';
const directories = [
    'src/app/api/analytics/overview',
    'src/app/api/analytics/growth',
    'src/app/api/analytics/funding',
    'src/app/api/analytics/compliance',
    'src/app/api/analytics/portfolio'
];

for (const dir of directories) {
    const fullPath = path.join(basePath, dir);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        console.log(`Created: ${fullPath}`);
    } else {
        console.log(`Already exists: ${fullPath}`);
    }
}

console.log('\nVerifying all directories...');
for (const dir of directories) {
    const fullPath = path.join(basePath, dir);
    if (fs.existsSync(fullPath)) {
        console.log(`✓ ${fullPath}`);
    } else {
        console.log(`✗ ${fullPath} NOT found`);
    }
}
