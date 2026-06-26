import nodemailer from 'nodemailer';

let transporter;

export const initMailTransporter = async () => {
  if (process.env.SMTP_HOST && process.env.SMTP_PORT) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('Nodemailer Custom SMTP transporter configured.');
  } else {
    // Fallback: Create test Ethereal account
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log(`Nodemailer Ethereal mock initialized. Test User: ${testAccount.user}`);
    } catch (err) {
      console.log('Failed to create Nodemailer Ethereal account. Falling back to console-logging mailer.');
      transporter = null;
    }
  }
};

export const sendMail = async ({ to, subject, text, html }) => {
  const from = process.env.EMAIL_FROM || '"LeadFlow CRM" <noreply@leadflowcrm.com>';
  
  if (!transporter) {
    console.log(`[EMAIL LOG] From: ${from} | To: ${to} | Subject: ${subject}`);
    console.log(`[EMAIL BODY] ${text}`);
    return { messageId: 'console-mock' };
  }

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    
    console.log(`Email sent successfully: ${info.messageId}`);
    if (transporter.options.host === 'smtp.ethereal.email') {
      console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
    return info;
  } catch (error) {
    console.error(`Error sending email: ${error.message}`);
    return { error: error.message };
  }
};
