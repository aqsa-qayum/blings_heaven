import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (transporter) {
    return transporter;
  }

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const fromEmail = process.env.SMTP_FROM || user;

  // Debug logging for environment variables
  // console.log('[Email] DEBUG - Environment variables check:');
  // console.log('[Email] SMTP_HOST:', host || 'NOT SET');
  // console.log('[Email] SMTP_PORT:', port);
  // console.log('[Email] SMTP_USER:', user || 'NOT SET');
  // console.log('[Email] SMTP_PASS:', pass ? '***SET***' : 'NOT SET');
  // console.log('[Email] SMTP_FROM:', fromEmail || 'NOT SET');

  if (!host || !user || !pass) {
    console.error('[Email] ERROR: SMTP configuration missing!');
    console.error('[Email] Missing:', !host ? 'SMTP_HOST ' : '', !user ? 'SMTP_USER ' : '', !pass ? 'SMTP_PASS' : '');
    throw new Error('SMTP configuration missing. Required: SMTP_HOST, SMTP_USER, SMTP_PASS');
  }

  console.log('[Email] Creating Nodemailer transporter...');
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  // console.log('[Email] Nodemailer configured with host:', host, 'port:', port, 'secure:', port === 465);
  return transporter;
}

function getFromEmail(): string {
  return process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@example.com';
}

export interface BankTransferNotificationData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: string;
  receiptUrl?: string;
  shippingAddress: string;
  city: string;
  items: Array<{ name: string; quantity: number; price: string }>;
}

export async function sendBankTransferNotification(
  adminEmail: string,
  data: BankTransferNotificationData
): Promise<boolean> {
  try {
    const transport = getTransporter();
    const fromEmail = getFromEmail();
    
    const itemsList = data.items
      .map(item => `• ${item.name} x${item.quantity} - Rs.${parseFloat(item.price).toLocaleString()}`)
      .join('\n');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #d4a574 0%, #c9956c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { background: #f9f9f9; padding: 30px; border: 1px solid #e0e0e0; }
            .alert { background: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .section { background: white; padding: 20px; border-radius: 5px; margin-bottom: 15px; border: 1px solid #eee; }
            .section h3 { margin-top: 0; color: #d4a574; border-bottom: 2px solid #d4a574; padding-bottom: 10px; }
            .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
            .info-label { font-weight: 600; color: #666; }
            .info-value { color: #333; }
            .total { font-size: 24px; font-weight: bold; color: #d4a574; text-align: center; padding: 20px; background: #fff8f0; border-radius: 5px; }
            .receipt-link { display: inline-block; background: #d4a574; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin-top: 10px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>New Bank Transfer Payment</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Order #${data.orderNumber}</p>
            </div>
            <div class="content">
              <div class="alert">
                <strong>Action Required:</strong> A customer has made a bank transfer payment. Please verify the receipt and update the order status.
              </div>
              
              <div class="section">
                <h3>Customer Information</h3>
                <div class="info-row">
                  <span class="info-label">Name:</span>
                  <span class="info-value">${data.customerName}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Email:</span>
                  <span class="info-value">${data.customerEmail}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Phone:</span>
                  <span class="info-value">${data.customerPhone}</span>
                </div>
              </div>

              <div class="section">
                <h3>Shipping Address</h3>
                <p style="margin: 0;">${data.shippingAddress}<br>${data.city}</p>
              </div>

              <div class="section">
                <h3>Order Items</h3>
                <pre style="margin: 0; font-family: inherit; white-space: pre-wrap;">${itemsList}</pre>
              </div>

              <div class="total">
                Total Amount: Rs.${parseFloat(data.total).toLocaleString()}
              </div>

              ${data.receiptUrl ? `
              <div class="section" style="text-align: center;">
                <h3>Payment Receipt</h3>
                <p>Customer has uploaded a payment receipt.</p>
                <a href="${data.receiptUrl}" class="receipt-link" target="_blank">View Receipt</a>
              </div>
              ` : `
              <div class="section" style="text-align: center; background: #fff3cd;">
                <p style="margin: 0; color: #856404;">No receipt uploaded yet. Customer may upload it later.</p>
              </div>
              `}
            </div>
            <div class="footer">
              <p>This is an automated notification from Blings Heaven.</p>
              <p>Please log in to the admin panel to verify and process this order.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const result = await transport.sendMail({
      from: fromEmail,
      to: adminEmail,
      subject: `New Bank Transfer Payment - Order #${data.orderNumber}`,
      html: htmlContent,
    });

    console.log('[Email] Bank transfer notification sent:', result.messageId);
    return true;
  } catch (error) {
    console.error('[Email] Failed to send bank transfer notification:', error);
    return false;
  }
}

export interface NewOrderNotificationData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: string;
  paymentMethod: string;
  shippingAddress: string;
  city: string;
  items: Array<{ name: string; quantity: number; price: string }>;
}

export async function sendNewOrderNotificationToAdmin(
  adminEmail: string,
  data: NewOrderNotificationData
): Promise<boolean> {
  try {
    const transport = getTransporter();
    const fromEmail = getFromEmail();
    
    const itemsList = data.items
      .map(item => `• ${item.name} x${item.quantity} - Rs.${parseFloat(item.price).toLocaleString()}`)
      .join('\n');

    const paymentMethodDisplay = data.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #d4a574 0%, #c9956c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { background: #f9f9f9; padding: 30px; border: 1px solid #e0e0e0; }
            .success { background: #d4edda; border: 1px solid #28a745; color: #155724; padding: 15px; border-radius: 5px; margin-bottom: 20px; text-align: center; }
            .section { background: white; padding: 20px; border-radius: 5px; margin-bottom: 15px; border: 1px solid #eee; }
            .section h3 { margin-top: 0; color: #d4a574; border-bottom: 2px solid #d4a574; padding-bottom: 10px; }
            .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
            .info-label { font-weight: 600; color: #666; }
            .info-value { color: #333; }
            .total { font-size: 24px; font-weight: bold; color: #d4a574; text-align: center; padding: 20px; background: #fff8f0; border-radius: 5px; }
            .payment-badge { display: inline-block; background: ${data.paymentMethod === 'bank_transfer' ? '#fff3cd' : '#d4edda'}; color: ${data.paymentMethod === 'bank_transfer' ? '#856404' : '#155724'}; padding: 8px 16px; border-radius: 20px; font-weight: 600; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>New Order Received!</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Order #${data.orderNumber}</p>
            </div>
            <div class="content">
              <div class="success">
                <strong>A new order has been placed on Blings Heaven!</strong>
              </div>
              
              <div class="section">
                <h3>Customer Information</h3>
                <div class="info-row">
                  <span class="info-label">Name:</span>
                  <span class="info-value">${data.customerName}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Email:</span>
                  <span class="info-value">${data.customerEmail}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Phone:</span>
                  <span class="info-value">${data.customerPhone}</span>
                </div>
              </div>

              <div class="section">
                <h3>Shipping Address</h3>
                <p style="margin: 0;">${data.shippingAddress}<br>${data.city}</p>
              </div>

              <div class="section">
                <h3>Payment Method</h3>
                <p style="margin: 0;"><span class="payment-badge">${paymentMethodDisplay}</span></p>
                ${data.paymentMethod === 'bank_transfer' ? '<p style="margin-top: 10px; color: #856404; font-size: 14px;">Bank transfer payment - please verify the payment before processing.</p>' : '<p style="margin-top: 10px; color: #155724; font-size: 14px;">Payment will be collected upon delivery.</p>'}
              </div>

              <div class="section">
                <h3>Order Items</h3>
                <pre style="margin: 0; font-family: inherit; white-space: pre-wrap;">${itemsList}</pre>
              </div>

              <div class="total">
                Total Amount: Rs.${parseFloat(data.total).toLocaleString()}
              </div>
            </div>
            <div class="footer">
              <p>This is an automated notification from Blings Heaven.</p>
              <p>Please log in to the admin panel to process this order.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const result = await transport.sendMail({
      from: fromEmail,
      to: adminEmail,
      subject: `New Order #${data.orderNumber} - ${paymentMethodDisplay} | Blings Heaven`,
      html: htmlContent,
    });

    console.log('[Email] New order notification sent to admin:', result.messageId);
    return true;
  } catch (error) {
    console.error('[Email] Failed to send new order notification:', error);
    return false;
  }
}

export async function sendPasswordResetEmail(
  email: string,
  resetLink: string,
  username: string
): Promise<boolean> {
  // console.log('[Email] ====== PASSWORD RESET EMAIL START ======');
  // console.log('[Email] Sending password reset email to:', email);
  // console.log('[Email] Username:', username);
  // console.log('[Email] Reset link:', resetLink);
  try {
    // console.log('[Email] Getting transporter...');
    const transport = getTransporter();
    // console.log('[Email] Transporter obtained successfully');
    const fromEmail = getFromEmail();
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #d4a574 0%, #c9956c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { background: #f9f9f9; padding: 30px; border: 1px solid #e0e0e0; }
            .section { background: white; padding: 20px; border-radius: 5px; margin-bottom: 15px; border: 1px solid #eee; text-align: center; }
            .reset-button { display: inline-block; background: #d4a574; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: 600; margin: 20px 0; }
            .reset-button:hover { background: #c9956c; }
            .warning { background: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 15px; border-radius: 5px; margin-top: 20px; font-size: 14px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Password Reset Request</h1>
            </div>
            <div class="content">
              <div class="section">
                <p>Hello ${username},</p>
                <p>We received a request to reset your password for your Blings Heaven admin account.</p>
                <p>Click the button below to reset your password:</p>
                <a href="${resetLink}" class="reset-button">Reset Password</a>
                <p style="margin-top: 20px; font-size: 14px; color: #666;">
                  Or copy and paste this link into your browser:<br>
                  <span style="word-break: break-all; color: #d4a574;">${resetLink}</span>
                </p>
              </div>
              <div class="warning">
                <strong>Security Notice:</strong>
                <ul style="margin: 10px 0 0 0; padding-left: 20px; text-align: left;">
                  <li>This link will expire in 1 hour</li>
                  <li>If you didn't request this reset, please ignore this email</li>
                  <li>Your password will remain unchanged until you create a new one</li>
                </ul>
              </div>
            </div>
            <div class="footer">
              <p>This is an automated message from Blings Heaven.</p>
              <p>Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    console.log('[Email] Attempting to send email via transport.sendMail...');
    const result = await transport.sendMail({
      from: fromEmail,
      to: email,
      subject: 'Password Reset Request - Blings Heaven Admin',
      html: htmlContent,
    });

    // console.log('[Email] Password reset email sent successfully!');
    // console.log('[Email] Message ID:', result.messageId);
    // console.log('[Email] Response:', result.response);
    // console.log('[Email] ====== PASSWORD RESET EMAIL END ======');
    return true;
  } catch (error: any) {
    console.error('[Email] ====== PASSWORD RESET EMAIL FAILED ======');
    // console.error('[Email] Error name:', error?.name);
    // console.error('[Email] Error message:', error?.message);
    // console.error('[Email] Error code:', error?.code);
    // console.error('[Email] Full error:', error);
    return false;
  }
}

export async function sendOrderConfirmationEmail(
  customerEmail: string,
  data: {
    orderNumber: string;
    customerName: string;
    total: string;
    paymentMethod: string;
    items: Array<{ name: string; quantity: number; price: string }>;
  }
): Promise<boolean> {
  try {
    const transport = getTransporter();
    const fromEmail = getFromEmail();
    
    const itemsList = data.items
      .map(item => `<tr><td style="padding: 10px; border-bottom: 1px solid #eee;">${item.name}</td><td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td><td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">Rs.${parseFloat(item.price).toLocaleString()}</td></tr>`)
      .join('');

    const paymentMethodDisplay = data.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #d4a574 0%, #c9956c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .header h1 { margin: 0; font-size: 28px; }
            .content { background: #f9f9f9; padding: 30px; border: 1px solid #e0e0e0; }
            .success { background: #d4edda; border: 1px solid #28a745; color: #155724; padding: 20px; border-radius: 5px; text-align: center; margin-bottom: 20px; }
            .order-table { width: 100%; border-collapse: collapse; background: white; border-radius: 5px; overflow: hidden; }
            .order-table th { background: #d4a574; color: white; padding: 12px; text-align: left; }
            .total-row { font-weight: bold; font-size: 18px; background: #fff8f0; }
            .payment-info { background: white; padding: 20px; border-radius: 5px; margin-top: 20px; border: 1px solid #eee; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Blings Heaven</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Thank you for your order!</p>
            </div>
            <div class="content">
              <div class="success">
                <h2 style="margin: 0 0 10px 0;">Order Confirmed!</h2>
                <p style="margin: 0;">Order Number: <strong>#${data.orderNumber}</strong></p>
              </div>
              
              <p>Dear ${data.customerName},</p>
              <p>Thank you for shopping with Blings Heaven! We have received your order and it is being processed.</p>

              <table class="order-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th style="text-align: center;">Qty</th>
                    <th style="text-align: right;">Price</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsList}
                  <tr class="total-row">
                    <td colspan="2" style="padding: 15px;">Total</td>
                    <td style="padding: 15px; text-align: right; color: #d4a574;">Rs.${parseFloat(data.total).toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>

              <div class="payment-info">
                <h3 style="margin-top: 0; color: #d4a574;">Payment Method</h3>
                <p style="margin: 0;"><strong>${paymentMethodDisplay}</strong></p>
                ${data.paymentMethod === 'bank_transfer' ? '<p style="margin-top: 10px; color: #666;">Please ensure you have completed your bank transfer. Your order will be processed once payment is verified.</p>' : '<p style="margin-top: 10px; color: #666;">Payment will be collected upon delivery.</p>'}
              </div>
            </div>
            <div class="footer">
              <p>If you have any questions, please contact us at blingheaven66@gmail.com</p>
              <p>&copy; ${new Date().getFullYear()} Blings Heaven. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const result = await transport.sendMail({
      from: fromEmail,
      to: customerEmail,
      subject: `Order Confirmed - #${data.orderNumber} | Blings Heaven`,
      html: htmlContent,
    });

    // console.log('[Email] Order confirmation email sent:', result.messageId);
    return true;
  } catch (error) {
    console.error('[Email] Failed to send order confirmation email:', error);
    return false;
  }
}
