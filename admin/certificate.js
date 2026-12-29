import { db } from "../firebase/firebase.js";
 
import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
 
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
 
// ======================
// Default Date
// ======================
 
const today = new Date();
 
const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
);
 
issueDate.value = localDate.toISOString().split("T")[0];
 
// Initially Hide Certificate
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
                firestoreId: studentDoc.id,
                ...studentData
            });
 
            const option = document.createElement("option");
 
            option.value = students.length - 1;
            option.textContent =
                studentData.name || "Unnamed Student";
 
            studentSelect.appendChild(option);
 
        });
 
        studentSelect.disabled = false;
 
    } catch (error) {
 
        console.error("Error loading students:", error);
 
        alert("Unable to load students.");
 
        studentSelect.disabled = false;
 
    }
 
}
 
loadStudents();
 
// ======================
// Reset Certificate
// ======================
 
function resetCertificate() {
 
    isCertificateGenerated = false;
 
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
 
    const student = students[studentIndex];
 
    if (!student) {
 
        alert("Student details not found.");
 
        return;
 
    }
 
    const selectedDate = new Date(
        issueDate.value + "T00:00:00"
    );
 
    if (Number.isNaN(selectedDate.getTime())) {
 
        alert("Please Select a Valid Date.");
 
        return;
 
    }
 
    const year = selectedDate.getFullYear();
 
    // Existing serial numbering format
    const serial = String(studentIndex + 1).padStart(4, "0");
 
    // Student Details
    studentName.textContent =
        student.name || "Student Name";
 
    courseName.textContent =
        student.course || "Course Name";
 
    // Student ID
    studentId.textContent =
        student.studentId || "SITA" + serial;
 
    // Certificate Number
    certificateNo.textContent =
        `SITA/${year}/${serial}`;
 
    // Issue Date
    issueDateText.textContent =
        selectedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
 
    // Show Certificate
    certificate.style.display = "block";
 
    isCertificateGenerated = true;
 
    downloadPdfBtn.disabled = false;
 
});
 
// ======================
// Download Certificate PDF
// ======================
 
downloadPdfBtn.addEventListener("click", async () => {
 
    if (!isCertificateGenerated) {
 
        alert("Please Generate Certificate First.");
 
        return;
 
    }
 
    if (typeof html2pdf === "undefined") {
 
        alert("PDF library is not loaded.");
 
        return;
 
    }
 
    const student = studentName.textContent
        .trim()
        .replace(/[\\/:*?"<>|]/g, "");
 
    const options = {
 
        margin: 0,
 
        filename: `${student}-Certificate.pdf`,
 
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
        downloadPdfBtn.textContent = "Downloading...";
 
        // Wait for fonts to load
        if (document.fonts) {
            await document.fonts.ready;
        }
 
        // Generate PDF
        await html2pdf()
            .set(options)
            .from(certificate)
            .save();
 
    } catch (error) {
 
        console.error("PDF Download Error:", error);
 
        alert("Unable to download certificate PDF.");
 
    } finally {
 
        downloadPdfBtn.disabled = false;
        downloadPdfBtn.textContent = "Download PDF";
 
    }
 
});
