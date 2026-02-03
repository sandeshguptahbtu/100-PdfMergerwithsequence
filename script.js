const PDFLib = window.PDFLib;

let selectedFiles = [];
let isSorted = false;

const fileInput = document.getElementById('fileInput');
const fileCount = document.getElementById('fileCount');
const fileList = document.getElementById('fileList');
const fileListItems = document.getElementById('fileListItems');
const sortBtn = document.getElementById('sortBtn');
const sortStatus = document.getElementById('sortStatus');
const mergeBtn = document.getElementById('mergeBtn');
const progress = document.getElementById('progress');
const message = document.getElementById('message');
const uploadBox = document.querySelector('.upload-box');

// File input change event
fileInput.addEventListener('change', handleFileSelect);

// Drag and drop events
uploadBox.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadBox.classList.add('dragover');
});

uploadBox.addEventListener('dragleave', () => {
    uploadBox.classList.remove('dragover');
});

uploadBox.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadBox.classList.remove('dragover');
    fileInput.files = e.dataTransfer.files;
    handleFileSelect();
});

// Natural sort function to handle numeric filenames
function naturalSort(a, b) {
    const aName = a.name.toLowerCase();
    const bName = b.name.toLowerCase();
    
    const aNumbers = aName.match(/\d+(\.\d+)?/g) || [];
    const bNumbers = bName.match(/\d+(\.\d+)?/g) || [];
    
    // Compare numeric parts
    for (let i = 0; i < Math.min(aNumbers.length, bNumbers.length); i++) {
        const aNum = parseFloat(aNumbers[i]);
        const bNum = parseFloat(bNumbers[i]);
        if (aNum !== bNum) {
            return aNum - bNum;
        }
    }
    
    // If numeric parts are equal, compare strings
    return aName.localeCompare(bName);
}

// Handle file selection
function handleFileSelect() {
    selectedFiles = Array.from(fileInput.files).filter(file => file.type === 'application/pdf');
    
    if (selectedFiles.length > 0) {
        // Sort files by natural order (numeric filenames)
        selectedFiles.sort(naturalSort);
        isSorted = true;
        sortStatus.classList.remove('hidden');
        
        fileCount.textContent = selectedFiles.length;
        updateFileList();
        sortBtn.disabled = true;
        mergeBtn.disabled = false;
    } else {
        resetUI();
    }
}

// Update file list display
function updateFileList() {
    fileList.classList.remove('hidden');
    fileListItems.innerHTML = selectedFiles.map((file, index) => `
        <li>
            <span>${index + 1}. ${file.name}</span>
            <button class="remove-btn" onclick="removeFile(${index})">Remove</button>
        </li>
    `).join('');
}

// Remove file from list
function removeFile(index) {
    selectedFiles.splice(index, 1);
    fileCount.textContent = selectedFiles.length;
    
    if (selectedFiles.length === 0) {
        resetUI();
    } else {
        updateFileList();
        isSorted = false;
        sortStatus.classList.add('hidden');
    }
}

// Sort files by name
sortBtn.addEventListener('click', () => {
    selectedFiles.sort(naturalSort);
    isSorted = true;
    sortStatus.classList.remove('hidden');
    updateFileList();
});

// Merge PDFs
mergeBtn.addEventListener('click', mergePdfs);

async function mergePdfs() {
    if (selectedFiles.length === 0) {
        showMessage('Please select at least one PDF', 'error');
        return;
    }

    try {
        mergeBtn.disabled = true;
        progress.classList.remove('hidden');
        message.classList.add('hidden');

        const mergedPdf = await PDFLib.PDFDocument.create();

        for (const file of selectedFiles) {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
            const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            pages.forEach(page => mergedPdf.addPage(page));
        }

        const pdfBytes = await mergedPdf.save();
        downloadPdf(pdfBytes);
        showMessage('✓ PDFs merged successfully!', 'success');
        resetUI();
    } catch (error) {
        console.error('Error:', error);
        showMessage('Error merging PDFs. Please try again.', 'error');
        mergeBtn.disabled = false;
    } finally {
        progress.classList.add('hidden');
    }
}

// Download merged PDF
function downloadPdf(pdfBytes) {
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'merged.pdf';
    link.click();
    window.URL.revokeObjectURL(url);
}

// Show message
function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
    message.classList.remove('hidden');
}

// Reset UI
function resetUI() {
    selectedFiles = [];
    isSorted = false;
    fileCount.textContent = '0';
    fileList.classList.add('hidden');
    fileListItems.innerHTML = '';
    sortBtn.disabled = true;
    sortStatus.classList.add('hidden');
    mergeBtn.disabled = true;
    fileInput.value = '';
}
