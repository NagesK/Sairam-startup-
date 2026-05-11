const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src/components/startups/StartupTable.tsx');
let content = fs.readFileSync(filePath, 'utf-8');

// First, let's update the joining date header - replace the entire th block
const joiningStart = content.indexOf('<th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">\n                 <div className="relative inline-flex items-center gap-1">\n                   <button\n                     type="button"\n                     onClick={() => toggleDateSort("joining")}"');

if (joiningStart > -1) {
  // Find the end of this th block - it's where we see: {openDateFilterMenu === "joining" ? (
  // And ends with ) : null} </th>
  const joiningEnd = content.indexOf('                   ) : null}\n                 </div>\n               </th>', joiningStart) + '                   ) : null}\n                 </div>\n               </th>'.length;
  
  if (joiningEnd > joiningStart) {
    const replacement = `<th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                 {renderDateColumnHeader("Date of Joining Incubator", "dateOfJoining", "joining")}
                 {openDateFilterMenu === "joining" ? (
                   <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                     <button
                       type="button"
                       onClick={() => openCustomDateRangeDialog("joining")}
                       className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                     >
                       Customize date range
                     </button>
                     <button
                       type="button"
                       onClick={() => resetDateRange("joining")}
                       className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                     >
                       Reset
                     </button>
                   </div>
                 ) : null}
               </th>`;
    
    content = content.substring(0, joiningStart) + replacement + content.substring(joiningEnd);
    console.log('✓ Updated joining date header');
  }
}

// Update registration date header
const registrationStart = content.indexOf('<th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">\n                 <div className="relative inline-flex items-center gap-1">\n                   <button\n                     type="button"\n                     onClick={() => toggleDateSort("registration")}"');

if (registrationStart > -1) {
  const registrationEnd = content.indexOf('                   ) : null}\n                 </div>\n               </th>', registrationStart) + '                   ) : null}\n                 </div>\n               </th>'.length;
  
  if (registrationEnd > registrationStart) {
    const replacement = `<th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                 {renderDateColumnHeader("Date of Registration", "dateOfRegistration", "registration")}
                 {openDateFilterMenu === "registration" ? (
                   <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                     <button
                       type="button"
                       onClick={() => openCustomDateRangeDialog("registration")}
                       className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                     >
                       Customize date range
                     </button>
                     <button
                       type="button"
                       onClick={() => resetDateRange("registration")}
                       className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                     >
                       Reset
                     </button>
                   </div>
                 ) : null}
               </th>`;
    
    content = content.substring(0, registrationStart) + replacement + content.substring(registrationEnd);
    console.log('✓ Updated registration date header');
  }
}

// Write the modified content back
fs.writeFileSync(filePath, content, 'utf-8');
console.log('✓ File updated successfully');
