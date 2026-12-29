import { db, storage } from "../firebase/firebase.js";

import {
    collection,
    getDocs,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import {
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";

// ======================
// DOM Elements
// ======================

const studentSelect = document.getElementById("studentSelect");
const issueDate = document.getElementById("issueDate");
const generateBtn = document.getElementById("generateBtn");
const downloadPdfBtn = document.getElementById("downloadPdfBtn");

const certificate = document.getElementById("certificate");

const studentName = document.getElementById("studentName");
const courseName = document.getElementById("courseName");
const studentId = document.getElementById("studentId");
const certificateNo = document.getElementById("certificateNo");
const issueDateText = document.getElementById("issueDateText");

let students = [];
let isCertificateGenerated = false;
let selectedStudent = null;

// ======================
// Default Date
// ======================

const today = new Date();

const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
);

issueDate.value = localDate.toISOString().split("T")[0];

certificate.style.display = "none";
downloadPdfBtn.disabled = true;

// ======================
// Load Students
// ======================

async function loadStudents() {

    try {

        studentSelect.disabled = true;

        const snapshot = await getDocs(
            collection(db, "students")
        );

        studentSelect.innerHTML =
            `<option value="">Select Student</option>`;

        students = [];

        snapshot.forEach((studentDoc) => {

            const studentData = studentDoc.data();

            students.push({
                ...studentData,
                firestoreId: studentDoc.id
            });

            const option = document.createElement("option");

            option.value = students.length - 1;
            option.textContent =
                studentData.name || "Unnamed Student";

            studentSelect.appendChild(option);

        });

    } catch (error) {

        console.error("Student Load Error:", error);

        alert("Unable to load students.");

    } finally {

        studentSelect.disabled = false;

    }

}

loadStudents();

// ======================
// Reset Certificate
// ======================

function resetCertificate() {

    isCertificateGenerated = false;
    selectedStudent = null;

    certificate.style.display = "none";
    downloadPdfBtn.disabled = true;

}

studentSelect.addEventListener("change", resetCertificate);
issueDate.addEventListener("change", resetCertificate);

// ======================
// Generate Certificate
// ======================

generateBtn.addEventListener("click", () => {

    if (studentSelect.value === "") {

        alert("Please Select Student.");
        return;

    }

    if (!issueDate.value) {

        alert("Please Select Issue Date.");
        return;

    }

    const studentIndex = Number(studentSelect.value);

    selectedStudent = students[studentIndex];

    if (!selectedStudent) {

        alert("Student details not found.");
        return;

    }

    const selectedDate = new Date(
        issueDate.value + "T00:00:00"
    );

    if (Number.isNaN(selectedDate.getTime())) {

        alert("Invalid Issue Date.");
        return;

    }

    const year = selectedDate.getFullYear();

    const serial = String(studentIndex + 1).padStart(4, "0");

    studentName.textContent =
        selectedStudent.name || "Student Name";

    courseName.textContent =
        selectedStudent.course || "Course Name";

    studentId.textContent =
        selectedStudent.studentId || "SITA" + serial;

    certificateNo.textContent =
        `SITA/${year}/${serial}`;

    issueDateText.textContent =
        selectedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });

    certificate.style.display = "block";

    isCertificateGenerated = true;
    downloadPdfBtn.disabled = false;

});

// ======================
// Generate, Upload and Download PDF
// ======================

downloadPdfBtn.addEventListener("click", async () => {

    if (!isCertificateGenerated || !selectedStudent) {

        alert("Please Generate Certificate First.");
        return;

    }

    if (typeof html2pdf === "undefined") {

        alert("PDF library is not loaded.");
        return;

    }

    const safeName = studentName.textContent
        .trim()
        .replace(/[\\/:*?"<>|]/g, "");

    const filename = `${safeName}-Certificate.pdf`;

    const options = {

        margin: 0,

        filename: filename,

        image: {
            type: "jpeg",
            quality: 0.98
        },

        html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#fffdf7",
            scrollX: 0,
            scrollY: 0
        },

        jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "landscape"
        },

        pagebreak: {
            mode: ["avoid-all"]
        }

    };

    try {

        downloadPdfBtn.disabled = true;
        generateBtn.disabled = true;
        studentSelect.disabled = true;
        issueDate.disabled = true;

        downloadPdfBtn.textContent = "Generating PDF...";

        if (document.fonts) {
            await document.fonts.ready;
        }

        // Generate PDF Blob
        const pdfBlob = await html2pdf()
            .set(options)
            .from(certificate)
            .outputPdf("blob");

        // Firebase Storage Path
        const storageRef = ref(
            storage,
            `certificates/${selectedStudent.firestoreId}/certificate.pdf`
        );

        downloadPdfBtn.textContent = "Uploading Certificate...";

        // Upload PDF
        await uploadBytes(storageRef, pdfBlob, {
            contentType: "application/pdf"
        });

        // Get PDF URL
        const certificateURL = await getDownloadURL(storageRef);

        // Update Student Firestore Record
        const studentRef = doc(
            db,
            "students",
            selectedStudent.firestoreId
        );

        await updateDoc(studentRef, {

            certificate: certificateURL,
            certificateNo: certificateNo.textContent,
            certificateIssueDate: issueDate.value

        });

        // Download PDF Locally
        const blobURL = URL.createObjectURL(pdfBlob);

        const link = document.createElement("a");

        link.href = blobURL;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(blobURL);
        }, 1000);

        alert(
            "Certificate uploaded successfully!\n" +
            "Student can now download it from the portal."
        );

    } catch (error) {

        console.error("Certificate Error:", error);

        alert(
            "Certificate upload failed. Please check Firebase Storage and Firestore permissions."
        );

    } finally {

        downloadPdfBtn.disabled = false;
        generateBtn.disabled = false;
        studentSelect.disabled = false;
        issueDate.disabled = false;

        downloadPdfBtn.textContent = "Download PDF";

    }

});
