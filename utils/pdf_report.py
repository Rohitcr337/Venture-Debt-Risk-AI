"""
PDF Report Generator
Creates a downloadable prediction report using ReportLab.
"""

import io
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import inch, mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    HRFlowable,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT


# ──────────────────────────────────────────────
# Color Palette
# ──────────────────────────────────────────────
NAVY = colors.HexColor("#0a0e27")
GOLD = colors.HexColor("#f0b429")
GREEN = colors.HexColor("#27ae60")
AMBER = colors.HexColor("#f39c12")
RED = colors.HexColor("#e74c3c")
LIGHT_GRAY = colors.HexColor("#f5f5f5")
DARK_GRAY = colors.HexColor("#333333")

TIER_COLORS = {"Low": GREEN, "Medium": AMBER, "High": RED}


def generate_prediction_pdf(
    startup_details: dict,
    predicted_tier: str,
    confidence_scores: dict,
    rationale: str,
    feature_contributions: dict = None,
) -> bytes:
    """
    Generate a PDF report for a venture debt risk prediction.

    Args:
        startup_details: dict of {feature_name: value}
        predicted_tier: "Low", "Medium", or "High"
        confidence_scores: dict of {tier: probability}
        rationale: human-readable explanation string
        feature_contributions: optional dict of {feature: contribution_value}

    Returns:
        PDF file as bytes
    """

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        topMargin=30 * mm,
        bottomMargin=20 * mm,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
    )

    styles = getSampleStyleSheet()
    elements = []

    # ── Custom styles ──
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=22,
        textColor=NAVY,
        spaceAfter=6,
        alignment=TA_CENTER,
    )
    subtitle_style = ParagraphStyle(
        "CustomSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=DARK_GRAY,
        alignment=TA_CENTER,
        spaceAfter=20,
    )
    heading_style = ParagraphStyle(
        "CustomHeading",
        parent=styles["Heading2"],
        fontSize=14,
        textColor=NAVY,
        spaceBefore=16,
        spaceAfter=8,
    )
    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["Normal"],
        fontSize=10,
        textColor=DARK_GRAY,
        leading=14,
    )
    tier_style = ParagraphStyle(
        "TierStyle",
        parent=styles["Title"],
        fontSize=28,
        textColor=TIER_COLORS.get(predicted_tier, DARK_GRAY),
        alignment=TA_CENTER,
        spaceBefore=10,
        spaceAfter=10,
    )

    # ── Header ──
    elements.append(Paragraph("Venture Debt Risk Assessment Report", title_style))
    elements.append(
        Paragraph(
            f"Generated on {datetime.now().strftime('%B %d, %Y at %I:%M %p')}",
            subtitle_style,
        )
    )
    elements.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=12))

    # ── Predicted Risk Tier ──
    elements.append(Paragraph("Predicted Risk Tier", heading_style))
    elements.append(Paragraph(f"⬤  {predicted_tier} Risk", tier_style))

    # ── Confidence Scores ──
    elements.append(Paragraph("Confidence Scores", heading_style))
    conf_data = [["Risk Tier", "Confidence"]]
    for tier, score in confidence_scores.items():
        conf_data.append([tier, f"{score:.1%}"])

    conf_table = Table(conf_data, colWidths=[3 * inch, 2 * inch])
    conf_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_GRAY]),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ])
    )
    elements.append(conf_table)
    elements.append(Spacer(1, 12))

    # ── Startup Details ──
    elements.append(Paragraph("Startup Details", heading_style))
    detail_data = [["Feature", "Value"]]
    for feat, val in startup_details.items():
        display_name = feat.replace("_", " ").title()
        if isinstance(val, float):
            display_val = f"{val:,.4f}" if val < 1 else f"{val:,.2f}"
        elif isinstance(val, int):
            display_val = f"{val:,}"
        else:
            display_val = str(val)
        detail_data.append([display_name, display_val])

    detail_table = Table(detail_data, colWidths=[3 * inch, 2.5 * inch])
    detail_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_GRAY]),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    elements.append(detail_table)
    elements.append(Spacer(1, 12))

    # ── Feature Contributions ──
    if feature_contributions:
        elements.append(Paragraph("Feature Contributions (SHAP)", heading_style))
        contrib_data = [["Feature", "Contribution"]]
        sorted_contribs = sorted(
            feature_contributions.items(), key=lambda x: abs(x[1]), reverse=True
        )
        for feat, val in sorted_contribs[:10]:
            display_name = feat.replace("_", " ").title()
            sign = "+" if val >= 0 else ""
            contrib_data.append([display_name, f"{sign}{val:.4f}"])

        contrib_table = Table(contrib_data, colWidths=[3 * inch, 2 * inch])
        contrib_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_GRAY]),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ])
        )
        elements.append(contrib_table)
        elements.append(Spacer(1, 12))

    # ── Rationale ──
    elements.append(Paragraph("Loan Decision Rationale", heading_style))
    elements.append(Paragraph(rationale, body_style))
    elements.append(Spacer(1, 20))

    # ── Footer ──
    elements.append(HRFlowable(width="100%", thickness=0.5, color=GOLD))
    footer_style = ParagraphStyle(
        "Footer",
        parent=styles["Normal"],
        fontSize=8,
        textColor=colors.grey,
        alignment=TA_CENTER,
    )
    elements.append(
        Paragraph(
            "This report was generated by the Venture Debt Risk Assessment System. "
            "It is intended for informational purposes only and does not constitute financial advice.",
            footer_style,
        )
    )

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
