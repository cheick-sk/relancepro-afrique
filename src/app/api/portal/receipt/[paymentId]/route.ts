// =====================================================
// RELANCEPRO AFRICA - Payment Receipt PDF Generator
// Génère un reçu PDF pour un paiement
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

// Simple PDF generation (without external libraries)
// For production, consider using @react-pdf/renderer or jspdf
function generateReceiptPDF(payment: {
  id: string;
  amount: number;
  currency: string;
  paidAt: Date | null;
  paymentMethod: string | null;
  reference: string | null;
  clientName: string;
  clientEmail: string;
  companyName: string;
  debtReference: string | null;
}): Buffer {
  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPaymentMethod = (method: string | null) => {
    switch (method) {
      case 'card':
        return 'Carte bancaire';
      case 'mobile_money':
        return 'Mobile Money';
      case 'bank_transfer':
        return 'Virement bancaire';
      default:
        return 'Paiement';
    }
  };

  // Generate a simple HTML receipt (can be converted to PDF in production)
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Reçu de paiement</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 600px;
      margin: 0 auto;
      padding: 40px;
      color: #333;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #f97316;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .logo {
      font-size: 24px;
      font-weight: bold;
      color: #f97316;
    }
    .title {
      font-size: 28px;
      margin-top: 10px;
    }
    .content {
      margin-bottom: 30px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 15px;
      padding-bottom: 15px;
      border-bottom: 1px solid #eee;
    }
    .label {
      color: #666;
      font-size: 14px;
    }
    .value {
      font-weight: bold;
    }
    .amount-section {
      text-align: center;
      padding: 30px;
      background: #f8f9fa;
      border-radius: 10px;
      margin: 20px 0;
    }
    .amount {
      font-size: 36px;
      color: #22c55e;
      font-weight: bold;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #eee;
      color: #666;
      font-size: 12px;
    }
    .status {
      display: inline-block;
      padding: 5px 15px;
      background: #dcfce7;
      color: #166534;
      border-radius: 20px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">RelancePro Africa</div>
    <div class="title">Reçu de paiement</div>
  </div>

  <div class="content">
    <div class="row">
      <div>
        <div class="label">Numéro de reçu</div>
        <div class="value">${payment.id.slice(-8).toUpperCase()}</div>
      </div>
      <div>
        <div class="label">Date</div>
        <div class="value">${formatDate(payment.paidAt)}</div>
      </div>
    </div>

    <div class="row">
      <div>
        <div class="label">Client</div>
        <div class="value">${payment.clientName}</div>
        <div style="font-size: 12px; color: #666;">${payment.clientEmail}</div>
      </div>
      <div>
        <div class="label">Entreprise</div>
        <div class="value">${payment.companyName}</div>
      </div>
    </div>

    ${payment.debtReference ? `
    <div class="row">
      <div>
        <div class="label">Référence facture</div>
        <div class="value">${payment.debtReference}</div>
      </div>
    </div>
    ` : ''}

    <div class="amount-section">
      <div class="label">Montant payé</div>
      <div class="amount">${formatCurrency(payment.amount, payment.currency)}</div>
      <div style="margin-top: 10px;">
        <span class="status">PAYÉ</span>
      </div>
    </div>

    <div class="row">
      <div>
        <div class="label">Méthode de paiement</div>
        <div class="value">${getPaymentMethod(payment.paymentMethod)}</div>
      </div>
      ${payment.reference ? `
      <div>
        <div class="label">Référence transaction</div>
        <div class="value">${payment.reference}</div>
      </div>
      ` : ''}
    </div>
  </div>

  <div class="footer">
    <p>Ce reçu a été généré automatiquement par RelancePro Africa.</p>
    <p>Pour toute question, contactez-nous à support@relancepro.africa</p>
  </div>
</body>
</html>
  `.trim();

  return Buffer.from(html, 'utf-8');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  try {
    const { paymentId } = await params;

    if (!paymentId) {
      return NextResponse.json(
        { error: 'ID de paiement requis' },
        { status: 400 }
      );
    }

    // Récupérer le paiement avec les informations associées
    const payment = await db.payment.findUnique({
      where: { id: paymentId },
      include: {
        debt: {
          include: {
            client: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json(
        { error: 'Paiement non trouvé' },
        { status: 404 }
      );
    }

    // Générer les données du reçu
    const receiptData = {
      id: payment.id,
      amount: payment.amount,
      currency: payment.currency,
      paidAt: payment.paidAt,
      paymentMethod: payment.paymentMethod,
      reference: payment.reference,
      clientName: payment.debt?.client?.name || 'Client',
      clientEmail: payment.debt?.client?.email || '',
      companyName: payment.debt?.client?.profile?.companyName || 'RelancePro Africa',
      debtReference: payment.debt?.reference || null,
    };

    // Générer le PDF (ici HTML pour simplicité, à convertir en PDF en production)
    const pdfBuffer = generateReceiptPDF(receiptData);

    // Retourner le fichier
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename="recu-${paymentId.slice(-8)}.html"`,
      },
    });
  } catch (error) {
    logger.error('receipt', 'Error generating receipt', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération du reçu' },
      { status: 500 }
    );
  }
}
