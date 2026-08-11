import { jsPDF } from "jspdf";
import type { SaleRecord } from "./types";
import { formatLKR, formatDateTime } from "./format";

export function buildInvoicePDF(sale: SaleRecord): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: [280, 500 + sale.lines.length * 16] });
  const pageWidth = 280;
  let y = 30;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(20, 20, 20);
  doc.text("ONYX NUTRITION", pageWidth / 2, y, { align: "center" });
  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text("Aussee Oats (Pvt) Ltd", pageWidth / 2, y, { align: "center" });
  y += 20;

  doc.setDrawColor(220, 220, 220);
  doc.line(20, y, pageWidth - 20, y);
  y += 16;

  doc.setFontSize(9);
  doc.setTextColor(30, 30, 30);
  doc.text(`Event: ${sale.eventName}`, 20, y);
  y += 13;
  doc.text(`Ref: ${sale.refNo}`, 20, y);
  y += 13;
  doc.text(`Date: ${formatDateTime(sale.createdAt)}`, 20, y);
  y += 13;
  doc.text(`Served by: ${sale.staffName}`, 20, y);
  y += 13;
  if (sale.customerName) {
    doc.text(`Customer: ${sale.customerName}`, 20, y);
    y += 13;
  }
  y += 6;
  doc.line(20, y, pageWidth - 20, y);
  y += 16;

  doc.setFont("helvetica", "bold");
  doc.text("Item", 20, y);
  doc.text("Qty", pageWidth - 110, y);
  doc.text("Amount", pageWidth - 20, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  y += 14;

  for (const line of sale.lines) {
    const lineTotal = line.unitPrice * line.qty;
    const nameLines = doc.splitTextToSize(line.name, 150);
    doc.text(nameLines, 20, y);
    doc.text(String(line.qty), pageWidth - 110, y);
    doc.text(formatLKR(lineTotal), pageWidth - 20, y, { align: "right" });
    y += 14 * nameLines.length;
  }

  y += 6;
  doc.line(20, y, pageWidth - 20, y);
  y += 16;

  doc.text("Subtotal", 20, y);
  doc.text(formatLKR(sale.subtotal), pageWidth - 20, y, { align: "right" });
  y += 14;

  if (sale.discountAmount > 0) {
    doc.setTextColor(180, 30, 30);
    doc.text("Discount", 20, y);
    doc.text("- " + formatLKR(sale.discountAmount), pageWidth - 20, y, { align: "right" });
    doc.setTextColor(30, 30, 30);
    y += 14;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL", 20, y);
  doc.text(formatLKR(sale.total), pageWidth - 20, y, { align: "right" });
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Payment: ${sale.paymentMethod}`, 20, y);
  y += 20;

  doc.setDrawColor(220, 220, 220);
  doc.line(20, y, pageWidth - 20, y);
  y += 16;

  doc.setFontSize(8);
  doc.setTextColor(140, 140, 140);
  doc.text("Thank you for your purchase!", pageWidth / 2, y, { align: "center" });
  y += 12;
  doc.text("All Rights Reserved - Built By Achintha Jayasekara", pageWidth / 2, y, {
    align: "center",
  });

  return doc;
}

export function invoiceFileName(sale: SaleRecord) {
  return `Onyx-Invoice-${sale.refNo}.pdf`;
}
