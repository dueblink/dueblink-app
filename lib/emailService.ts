import "server-only";
import { Resend } from "resend";

// ============================================================
// Safe runtime environment check
// ============================================================

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey || apiKey.trim() === "") {
    throw new Error(
      "Missing RESEND_API_KEY. Check your .env.local file."
    );
  }

  return new Resend(apiKey);
};

const EMAIL_FROM = "DueBlink <no-reply@dueblink.com>";

// ============================================================
// Welcome Email
// ============================================================

export async function sendWelcomeEmail(
  toEmail: string,
  userName: string
) {
  try {
    const resend = getResendClient();

    const displayName = userName
      ? userName.trim()
      : "there";

    const data = await resend.emails.send({
      from: EMAIL_FROM,
      to: [toEmail],

      subject:
        "Welcome to DueBlink! 🚀 Your account is ready",

      html: `
        <!DOCTYPE html>
        <html lang="en">

        <head>
          <meta charset="utf-8">

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          >

          <title>Welcome to DueBlink</title>

          <style>
            @media screen and (max-width: 600px) {

              .content-padding {
                padding: 28px 20px !important;
              }

              .header-padding {
                padding: 22px 20px 18px !important;
              }

              .footer-padding {
                padding: 22px 20px !important;
              }

              .welcome-title {
                font-size: 24px !important;
                line-height: 1.25 !important;
              }

              .welcome-text {
                font-size: 14px !important;
                line-height: 1.6 !important;
              }

              .step-td {
                display: block !important;
                width: 100% !important;
                padding: 0 0 10px 0 !important;
              }

              .step-td-last {
                padding-bottom: 0 !important;
              }

              .step-card {
                width: 100% !important;
              }

              .dashboard-button {
                display: block !important;
                width: auto !important;
                max-width: 100% !important;
                padding: 14px 22px !important;
                font-size: 14px !important;
              }

              .outer-container {
                border-radius: 18px !important;
              }
            }
          </style>

          <!--[if mso]>
          <noscript>
            <xml>
              <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
              </o:OfficeDocumentSettings>
            </xml>
          </noscript>
          <![endif]-->
        </head>

        <body
          style="
            margin:0;
            padding:0;
            background-color:#F8FAFC;
            font-family:-apple-system,BlinkMacSystemFont,
            'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
            -webkit-font-smoothing:antialiased;
            color:#0F172A;
          "
        >

          <table
            border="0"
            cellpadding="0"
            cellspacing="0"
            width="100%"
            style="
              table-layout:fixed;
              background-color:#F8FAFC;
              padding:32px 12px;
            "
          >

            <tr>
              <td align="center">

                <!-- MAIN CONTAINER -->

                <table
                  border="0"
                  cellpadding="0"
                  cellspacing="0"
                  width="100%"
                  class="outer-container"
                  style="
                    max-width:620px;
                    background-color:#ffffff;
                    border-radius:24px;
                    overflow:hidden;
                    border:1px solid #E2E8F0;
                    box-shadow:
                      0 10px 25px -5px rgba(0,0,0,0.04),
                      0 8px 10px -6px rgba(0,0,0,0.04);
                  "
                >

                  <!-- ==================================================
                      HEADER
                  =================================================== -->

                  <tr>
                    <td
                      align="left"
                      class="header-padding"
                      style="
                        padding:28px 36px 20px;
                        background-color:#ffffff;
                        border-bottom:1px solid #F1F5F9;
                      "
                    >

                      <a
                        href="https://dueblink.com/"
                        target="_blank"
                        style="
                          text-decoration:none;
                          display:inline-block;
                        "
                      >

                        <img
                          src="https://dueblink.com/logo.png"
                          alt="DueBlink Logo"
                          width="130"
                          style="
                            display:block;
                            width:130px;
                            height:auto;
                            border:0;
                            outline:none;
                            text-decoration:none;
                          "
                        />

                      </a>

                    </td>
                  </tr>

                  <!-- ==================================================
                      BODY
                  =================================================== -->

                  <tr>
                    <td
                      class="content-padding"
                      style="
                        padding:36px 36px 28px;
                      "
                    >

                      <!-- BADGE -->

                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        style="margin-bottom:16px;"
                      >

                        <tr>
                          <td
                            style="
                              background:#ffffff;
                              border:1px solid #E2E8F0;
                              border-radius:100px;
                              padding:5px 12px;
                            "
                          >

                            <span
                              style="
                                font-size:11px;
                                font-weight:800;
                                color:#0F172A;
                                letter-spacing:.5px;
                                text-transform:uppercase;
                              "
                            >
                              ✨ WELCOME ONBOARD
                            </span>

                          </td>
                        </tr>

                      </table>

                      <!-- HEADLINE -->

                      <h1
                        class="welcome-title"
                        style="
                          font-size:26px;
                          font-weight:900;
                          color:#0F172A;
                          margin:0 0 14px;
                          letter-spacing:-.6px;
                          line-height:1.25;
                        "
                      >
                        Welcome to DueBlink,
                        ${displayName}! 🎉
                      </h1>

                      <!-- INTRO -->

                      <p
                        class="welcome-text"
                        style="
                          font-size:15px;
                          line-height:1.6;
                          color:#475569;
                          margin:0 0 16px;
                          font-weight:400;
                        "
                      >
                        Your DueBlink account is ready.
                      </p>

                      <p
                        class="welcome-text"
                        style="
                          font-size:15px;
                          line-height:1.6;
                          color:#475569;
                          margin:0 0 24px;
                          font-weight:400;
                        "
                      >
                        Add your first pending payment and DueBlink
                        takes it from there: it writes each reminder,
                        follows up on time, and shows you who to
                        chase today. Your client can reply in one tap.
                      </p>

                      <!-- ==================================================
                            3 STEP WORKSPACE CARD
                      =================================================== -->

                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        width="100%"
                        style="
                          background:#FAFBFD;
                          border-radius:16px;
                          margin-bottom:24px;
                          border:1px solid #E2E8F0;
                        "
                      >

                        <tr>
                          <td style="padding:18px;">

                            <p
                              style="
                                font-size:11px;
                                font-weight:900;
                                color:#245B92;
                                margin:0 0 14px;
                                text-transform:uppercase;
                                letter-spacing:.8px;
                              "
                            >
                              🚀 NOW THAT YOU HAVE AN ACCOUNT
                            </p>

                            <!-- STEPS -->

                            <table
                              border="0"
                              cellpadding="0"
                              cellspacing="0"
                              width="100%"
                            >

                              <tr>

                                <!-- STEP 1 -->

                                <td
                                  width="33.33%"
                                  valign="top"
                                  class="step-td"
                                  style="
                                    padding-right:8px;
                                  "
                                >

                                  <table
                                    border="0"
                                    cellpadding="0"
                                    cellspacing="0"
                                    width="100%"
                                    class="step-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:12px;
                                    "
                                  >

                                    <tr>
                                      <td style="padding:12px;">

                                        <div
                                          style="
                                            font-size:11px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:3px;
                                          "
                                        >
                                          ①
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            font-weight:800;
                                            color:#0F172A;
                                            line-height:1.3;
                                            margin-bottom:3px;
                                          "
                                        >
                                          ADD A PAYMENT
                                        </div>

                                        <div
                                          style="
                                            font-size:10px;
                                            color:#64748B;
                                            line-height:1.4;
                                          "
                                        >
                                          Client, amount, due date.
                                        </div>

                                      </td>
                                    </tr>

                                  </table>

                                </td>

                                <!-- STEP 2 -->

                                <td
                                  width="33.33%"
                                  valign="top"
                                  class="step-td"
                                  style="
                                    padding-left:4px;
                                    padding-right:4px;
                                  "
                                >

                                  <table
                                    border="0"
                                    cellpadding="0"
                                    cellspacing="0"
                                    width="100%"
                                    class="step-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:12px;
                                    "
                                  >

                                    <tr>
                                      <td style="padding:12px;">

                                        <div
                                          style="
                                            font-size:11px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:3px;
                                          "
                                        >
                                          ②
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            font-weight:800;
                                            color:#0F172A;
                                            line-height:1.3;
                                            margin-bottom:3px;
                                          "
                                        >
                                          REMINDERS
                                        </div>

                                        <div
                                          style="
                                            font-size:10px;
                                            color:#64748B;
                                            line-height:1.4;
                                          "
                                        >
                                          Send in one tap.
                                        </div>

                                      </td>
                                    </tr>

                                  </table>

                                </td>

                                <!-- STEP 3 -->

                                <td
                                  width="33.33%"
                                  valign="top"
                                  class="step-td step-td-last"
                                  style="
                                    padding-left:8px;
                                  "
                                >

                                  <table
                                    border="0"
                                    cellpadding="0"
                                    cellspacing="0"
                                    width="100%"
                                    class="step-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:12px;
                                    "
                                  >

                                    <tr>
                                      <td style="padding:12px;">

                                        <div
                                          style="
                                            font-size:11px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:3px;
                                          "
                                        >
                                          ③
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            font-weight:800;
                                            color:#0F172A;
                                            line-height:1.3;
                                            margin-bottom:3px;
                                          "
                                        >
                                          GET PAID
                                        </div>

                                        <div
                                          style="
                                            font-size:10px;
                                            color:#64748B;
                                            line-height:1.4;
                                          "
                                        >
                                          Client pays or gives a date.
                                        </div>

                                      </td>
                                    </tr>

                                  </table>

                                </td>

                              </tr>

                            </table>

                          </td>
                        </tr>

                      </table>

                      <!-- ==================================================
                            CTA
                      =================================================== -->

                      <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="margin-bottom:24px;"
                      >

                        <tr>
                          <td align="center">

                            <a
                              href="https://dueblink.com/dashboard"
                              target="_blank"
                              class="dashboard-button"
                              style="
                                font-size:14px;
                                font-weight:800;
                                color:#ffffff;
                                text-decoration:none;
                                padding:15px 32px;
                                border-radius:14px;
                                background:#245B92;
                                display:inline-block;
                                text-align:center;
                              "
                            >
                              Open Your Dashboard →
                            </a>

                          </td>
                        </tr>

                      </table>

                      <!-- ==================================================
                            PRO TIP
                      =================================================== -->

                      <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                          border-left:4px solid #20B8BE;
                          background:#F0FDFA;
                          border-radius:0 12px 12px 0;
                        "
                      >

                        <tr>

                          <td style="padding:14px 16px;">

                            <p
                              style="
                                font-size:11px;
                                font-weight:900;
                                color:#0F766E;
                                margin:0 0 3px;
                                text-transform:uppercase;
                                letter-spacing:.5px;
                              "
                            >
                              💡 PRO TIP
                            </p>

                            <p
                              style="
                                font-size:12px;
                                line-height:1.5;
                                color:#115E59;
                                margin:0;
                                font-weight:500;
                              "
                            >
                              Keep your client records and payment
                              follow-ups organized in one place so
                              no overdue payment gets forgotten.
                            </p>

                          </td>

                        </tr>

                      </table>

                    </td>
                  </tr>

                  <!-- ==================================================
                      FOOTER
                  =================================================== -->

                  <tr>
                    <td
                      align="center"
                      class="footer-padding"
                      style="
                        padding:24px 36px;
                        background:#F8FAFC;
                        border-top:1px solid #F1F5F9;
                      "
                    >

                      <p
                        style="
                          font-size:11px;
                          color:#94A3B8;
                          margin:0 0 4px;
                          line-height:1.4;
                        "
                      >
                        © 2026 DueBlink. All rights reserved.
                      </p>

                      <p
                        style="
                          font-size:11px;
                          color:#94A3B8;
                          margin:0;
                          line-height:1.4;
                        "
                      >
                        You are receiving this email because
                        you created an account on DueBlink.
                      </p>

                    </td>
                  </tr>

                </table>

              </td>
            </tr>

          </table>

        </body>
        </html>
      `,
    });

    return {
      success: true,
      data,
    };

  } catch (error) {
    console.error(
      "Failed to send welcome email:",
      error
    );

    return {
      success: false,
      error,
    };
  }
}

// ============================================================
// Pro Upgrade / Purchase Email
// ============================================================

export async function sendProWelcomeEmail(
  toEmail: string,
  userName: string
) {
  try {
    const resend = getResendClient();

    const displayName = userName
      ? userName.trim()
      : "there";

    const data = await resend.emails.send({
      from: EMAIL_FROM,
      to: [toEmail],

      subject:
        "🎉 Welcome to DueBlink Pro — You're upgraded!",

      html: `
        <!DOCTYPE html>
        <html lang="en">

        <head>

          <meta charset="utf-8">

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          >

          <title>Welcome to DueBlink Pro</title>

          <style>

            @media screen and (max-width:600px) {

              .pro-content-padding {
                padding:28px 20px !important;
              }

              .pro-header-padding {
                padding:22px 20px 18px !important;
              }

              .pro-footer-padding {
                padding:22px 20px !important;
              }

              .pro-title {
                font-size:25px !important;
                line-height:1.25 !important;
              }

              .pro-text {
                font-size:14px !important;
                line-height:1.6 !important;
              }

              .pro-feature-td {
                display:block !important;
                width:100% !important;
                padding:0 0 10px 0 !important;
              }

              .pro-feature-last {
                padding-bottom:0 !important;
              }

              .pro-feature-card {
                width:100% !important;
              }

              .pro-dashboard-button {
                display:block !important;
                width:auto !important;
                max-width:100% !important;
                padding:14px 22px !important;
                font-size:14px !important;
              }

              .pro-container {
                border-radius:18px !important;
              }

            }

          </style>

          <!--[if mso]>
          <noscript>
            <xml>
              <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
              </o:OfficeDocumentSettings>
            </xml>
          </noscript>
          <![endif]-->

        </head>

        <body
          style="
            margin:0;
            padding:0;
            background:#F8FAFC;
            font-family:-apple-system,BlinkMacSystemFont,
            'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
            -webkit-font-smoothing:antialiased;
            color:#0F172A;
          "
        >

          <table
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="
              background:#F8FAFC;
              padding:32px 12px;
              table-layout:fixed;
            "
          >

            <tr>

              <td align="center">

                <!-- ==================================================
                    MAIN PRO CONTAINER
                =================================================== -->

                <table
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  class="pro-container"
                  style="
                    max-width:620px;
                    background:#ffffff;
                    border-radius:24px;
                    overflow:hidden;
                    border:1px solid #E2E8F0;
                    box-shadow:
                      0 10px 25px -5px rgba(0,0,0,0.04),
                      0 8px 10px -6px rgba(0,0,0,0.04);
                  "
                >

                  <!-- ==================================================
                      HEADER
                  =================================================== -->

                  <tr>

                    <td
                      align="left"
                      class="pro-header-padding"
                      style="
                        padding:28px 36px 20px;
                        background:#ffffff;
                        border-bottom:1px solid #F1F5F9;
                      "
                    >

                      <a
                        href="https://dueblink.com/"
                        target="_blank"
                        style="
                          text-decoration:none;
                          display:inline-block;
                        "
                      >

                        <img
                          src="https://dueblink.com/logo.png"
                          alt="DueBlink Logo"
                          width="130"
                          style="
                            display:block;
                            width:130px;
                            height:auto;
                            border:0;
                            outline:none;
                            text-decoration:none;
                          "
                        />

                      </a>

                    </td>

                  </tr>

                  <!-- ==================================================
                      BODY
                  =================================================== -->

                  <tr>

                    <td
                      class="pro-content-padding"
                      style="
                        padding:36px 36px 28px;
                      "
                    >

                      <!-- PRO BADGE -->

                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        style="margin-bottom:16px;"
                      >

                        <tr>

                          <td
                            style="
                              background:#F0FDFA;
                              border:1px solid #99F6E4;
                              border-radius:100px;
                              padding:6px 13px;
                            "
                          >

                            <span
                              style="
                                font-size:11px;
                                font-weight:900;
                                color:#0F766E;
                                letter-spacing:.5px;
                                text-transform:uppercase;
                              "
                            >
                              ✨ PRO ACTIVATED
                            </span>

                          </td>

                        </tr>

                      </table>

                      <!-- ==================================================
                          HEADLINE
                      =================================================== -->

                      <h1
                        class="pro-title"
                        style="
                          font-size:28px;
                          font-weight:900;
                          color:#0F172A;
                          margin:0 0 14px;
                          letter-spacing:-.7px;
                          line-height:1.25;
                        "
                      >
                        Welcome to DueBlink Pro,
                        ${displayName}! 🎉
                      </h1>

                      <!-- ==================================================
                          INTRO
                      =================================================== -->

                      <p
                        class="pro-text"
                        style="
                          font-size:15px;
                          line-height:1.6;
                          color:#475569;
                          margin:0 0 16px;
                        "
                      >
                        Your Pro upgrade is now active.
                      </p>

                      <p
                        class="pro-text"
                        style="
                          font-size:15px;
                          line-height:1.6;
                          color:#475569;
                          margin:0 0 24px;
                        "
                      >
                        Your payment was successfully verified
                        and your account has been upgraded to
                        DueBlink Pro.
                      </p>

                      <!-- ==================================================
                          PRO FEATURES CONTAINER
                      =================================================== -->

                      <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                          background:#FAFBFD;
                          border:1px solid #E2E8F0;
                          border-radius:16px;
                          margin-bottom:24px;
                        "
                      >

                        <tr>

                          <td style="padding:18px;">

                            <!-- SECTION TITLE -->

                            <p
                              style="
                                font-size:12px;
                                font-weight:900;
                                color:#245B92;
                                margin:0 0 14px;
                                text-transform:uppercase;
                                letter-spacing:.7px;
                              "
                            >
                              🚀 YOUR PRO ACCESS INCLUDES
                            </p>

                            <!-- ==================================================
                                    FEATURE ROW 1
                            =================================================== -->

                            <table
                              width="100%"
                              cellpadding="0"
                              cellspacing="0"
                              border="0"
                            >

                              <tr>

                                <!-- AI REMINDERS -->

                                <td
                                  width="50%"
                                  valign="top"
                                  class="pro-feature-td"
                                  style="padding-right:5px;"
                                >

                                  <table
                                    width="100%"
                                    cellpadding="0"
                                    cellspacing="0"
                                    border="0"
                                    class="pro-feature-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:14px;
                                    "
                                  >

                                    <tr>

                                      <td style="padding:14px;">

                                        <div
                                          style="
                                            font-size:12px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:5px;
                                            line-height:1.3;
                                          "
                                        >
                                          ⏰ AUTOMATIC FOLLOW-UPS
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            color:#64748B;
                                            line-height:1.5;
                                          "
                                        >
                                          A heads-up 3 days before,
                                          then on the due date, day 7
                                          and day 14.
                                        </div>

                                      </td>

                                    </tr>

                                  </table>

                                </td>

                                <!-- BLINK WRITER -->

                                <td
                                  width="50%"
                                  valign="top"
                                  class="pro-feature-td"
                                  style="padding-left:5px;"
                                >

                                  <table
                                    width="100%"
                                    cellpadding="0"
                                    cellspacing="0"
                                    border="0"
                                    class="pro-feature-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:14px;
                                    "
                                  >

                                    <tr>

                                      <td style="padding:14px;">

                                        <div
                                          style="
                                            font-size:12px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:5px;
                                            line-height:1.3;
                                          "
                                        >
                                          🤖 BLINK WRITER
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            color:#64748B;
                                            line-height:1.5;
                                          "
                                        >
                                          Writes each follow-up
                                          for the right stage.
                                        </div>

                                      </td>

                                    </tr>

                                  </table>

                                </td>

                              </tr>

                            </table>

                            <!-- ==================================================
                                    FEATURE ROW 2
                            =================================================== -->

                            <table
                              width="100%"
                              cellpadding="0"
                              cellspacing="0"
                              border="0"
                              style="margin-top:10px;"
                            >

                              <tr>

                                <!-- TRACKING -->

                                <td
                                  width="50%"
                                  valign="top"
                                  class="pro-feature-td"
                                  style="padding-right:5px;"
                                >

                                  <table
                                    width="100%"
                                    cellpadding="0"
                                    cellspacing="0"
                                    border="0"
                                    class="pro-feature-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:14px;
                                    "
                                  >

                                    <tr>

                                      <td style="padding:14px;">

                                        <div
                                          style="
                                            font-size:12px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:5px;
                                            line-height:1.3;
                                          "
                                        >
                                          ✅ PAID IN ONE CLICK
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            color:#64748B;
                                            line-height:1.5;
                                          "
                                        >
                                          Mark paid straight
                                          from your email.
                                        </div>

                                      </td>

                                    </tr>

                                  </table>

                                </td>

                                <!-- UNLIMITED CLIENTS -->

                                <td
                                  width="50%"
                                  valign="top"
                                  class="pro-feature-td pro-feature-last"
                                  style="padding-left:5px;"
                                >

                                  <table
                                    width="100%"
                                    cellpadding="0"
                                    cellspacing="0"
                                    border="0"
                                    class="pro-feature-card"
                                    style="
                                      background:#ffffff;
                                      border:1px solid #E2E8F0;
                                      border-radius:14px;
                                    "
                                  >

                                    <tr>

                                      <td style="padding:14px;">

                                        <div
                                          style="
                                            font-size:12px;
                                            font-weight:900;
                                            color:#245B92;
                                            margin-bottom:5px;
                                            line-height:1.3;
                                          "
                                        >
                                          ✨ UNLIMITED AI REMINDERS
                                        </div>

                                        <div
                                          style="
                                            font-size:11px;
                                            color:#64748B;
                                            line-height:1.5;
                                          "
                                        >
                                          Shorter, softer or in
                                          Hindi in one tap.
                                        </div>

                                      </td>

                                    </tr>

                                  </table>

                                </td>

                              </tr>

                            </table>

                          </td>

                        </tr>

                      </table>

                      <!-- ==================================================
                          CTA
                      =================================================== -->

                      <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="margin-bottom:24px;"
                      >

                        <tr>

                          <td align="center">

                            <a
                              href="https://dueblink.com/dashboard"
                              target="_blank"
                              class="pro-dashboard-button"
                              style="
                                font-size:14px;
                                font-weight:800;
                                color:#ffffff;
                                text-decoration:none;
                                padding:15px 32px;
                                border-radius:14px;
                                background:#245B92;
                                display:inline-block;
                                text-align:center;
                              "
                            >
                              Open Your Pro Dashboard →
                            </a>

                          </td>

                        </tr>

                      </table>

                      <!-- ==================================================
                          PRO TIP
                      =================================================== -->

                      <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                          border-left:4px solid #20B8BE;
                          background:#F0FDFA;
                          border-radius:0 12px 12px 0;
                        "
                      >

                        <tr>

                          <td style="padding:14px 16px;">

                            <p
                              style="
                                font-size:11px;
                                font-weight:900;
                                color:#0F766E;
                                margin:0 0 3px;
                                text-transform:uppercase;
                                letter-spacing:.5px;
                              "
                            >
                              💡 PRO TIP
                            </p>

                            <p
                              style="
                                font-size:12px;
                                line-height:1.5;
                                color:#115E59;
                                margin:0;
                                font-weight:500;
                              "
                            >
                              Start by adding your clients and
                              let DueBlink help you stay on top
                              of every payment follow-up.
                            </p>

                          </td>

                        </tr>

                      </table>

                    </td>

                  </tr>

                  <!-- ==================================================
                      FOOTER
                  =================================================== -->

                  <tr>

                    <td
                      align="center"
                      class="pro-footer-padding"
                      style="
                        padding:24px 36px;
                        background:#F8FAFC;
                        border-top:1px solid #F1F5F9;
                      "
                    >

                      <p
                        style="
                          font-size:11px;
                          color:#94A3B8;
                          margin:0 0 4px;
                          line-height:1.4;
                        "
                      >
                        © 2026 DueBlink. All rights reserved.
                      </p>

                      <p
                        style="
                          font-size:11px;
                          color:#94A3B8;
                          margin:0;
                          line-height:1.4;
                        "
                      >
                        You are receiving this email because
                        you upgraded your account to DueBlink Pro.
                      </p>

                    </td>

                  </tr>

                </table>

              </td>

            </tr>

          </table>

        </body>

        </html>
      `,
    });

    return {
      success: true,
      data,
    };

  } catch (error) {
    console.error(
      "Failed to send Pro welcome email:",
      error
    );

    return {
      success: false,
      error,
    };
  }
}

// ============================================================
// Password Reset Email
// ============================================================

export async function sendPasswordResetEmail(
  toEmail: string,
  resetLink: string
) {
  try {
    const resend = getResendClient();

    const data = await resend.emails.send({
      from: EMAIL_FROM,
      to: [toEmail],

      subject: "Reset your DueBlink password",

      html: `
        <!DOCTYPE html>
        <html lang="en">

        <head>
          <meta charset="utf-8">

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          >

          <title>Reset your DueBlink password</title>
        </head>

        <body
          style="
            margin:0;
            padding:0;
            background-color:#F8FAFC;
            font-family:-apple-system,BlinkMacSystemFont,
            'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
            color:#0F172A;
          "
        >

          <table
            border="0"
            cellpadding="0"
            cellspacing="0"
            width="100%"
            style="
              background-color:#F8FAFC;
              padding:32px 12px;
            "
          >

            <tr>
              <td align="center">

                <table
                  border="0"
                  cellpadding="0"
                  cellspacing="0"
                  width="100%"
                  style="
                    max-width:620px;
                    background-color:#ffffff;
                    border-radius:24px;
                    overflow:hidden;
                    border:1px solid #E2E8F0;
                  "
                >

                  <!-- HEADER -->

                  <tr>
                    <td
                      style="
                        padding:28px 36px 20px;
                        background-color:#ffffff;
                        border-bottom:1px solid #F1F5F9;
                      "
                    >

                      <a
                        href="https://dueblink.com/"
                        target="_blank"
                        style="
                          text-decoration:none;
                          display:inline-block;
                        "
                      >

                        <img
                          src="https://dueblink.com/logo.png"
                          alt="DueBlink Logo"
                          width="130"
                          style="
                            display:block;
                            width:130px;
                            height:auto;
                            border:0;
                          "
                        />

                      </a>

                    </td>
                  </tr>

                  <!-- BODY -->

                  <tr>
                    <td
                      style="
                        padding:40px 36px 36px;
                      "
                    >

                      <h1
                        style="
                          margin:0 0 14px;
                          font-size:28px;
                          line-height:1.25;
                          font-weight:800;
                          color:#0F172A;
                        "
                      >
                        Reset your password
                      </h1>

                      <p
                        style="
                          margin:0 0 18px;
                          font-size:15px;
                          line-height:1.7;
                          color:#475569;
                        "
                      >
                        We received a request to reset your
                        DueBlink password.
                      </p>

                      <p
                        style="
                          margin:0 0 28px;
                          font-size:15px;
                          line-height:1.7;
                          color:#475569;
                        "
                      >
                        Click the button below to create a new
                        password for your account.
                      </p>

                      <!-- RESET BUTTON -->

                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                      >
                        <tr>
                          <td
                            style="
                              border-radius:10px;
                              background-color:#245B92;
                            "
                          >

                            <a
                              href="${resetLink}"
                              target="_blank"
                              style="
                                display:inline-block;
                                padding:14px 24px;
                                color:#ffffff;
                                text-decoration:none;
                                font-size:14px;
                                font-weight:700;
                                border-radius:10px;
                              "
                            >
                              Reset Password
                            </a>

                          </td>
                        </tr>
                      </table>

                      <p
                        style="
                          margin:28px 0 0;
                          font-size:13px;
                          line-height:1.6;
                          color:#64748B;
                        "
                      >
                        If you didn't request a password reset,
                        you can safely ignore this email.
                      </p>

                      <p
                        style="
                          margin:18px 0 0;
                          font-size:12px;
                          line-height:1.6;
                          color:#94A3B8;
                        "
                      >
                        For your security, this password reset
                        link is temporary and can only be used
                        once.
                      </p>

                    </td>
                  </tr>

                  <!-- FOOTER -->

                  <tr>
                    <td
                      align="center"
                      style="
                        padding:24px 36px;
                        background:#F8FAFC;
                        border-top:1px solid #F1F5F9;
                      "
                    >

                      <p
                        style="
                          font-size:11px;
                          color:#94A3B8;
                          margin:0;
                        "
                      >
                        © 2026 DueBlink. All rights reserved.
                      </p>

                    </td>
                  </tr>

                </table>

              </td>
            </tr>

          </table>

        </body>

        </html>
      `,
    });

    return {
      success: true,
      data,
    };

  } catch (error) {
    console.error(
      "Failed to send password reset email:",
      error
    );

    return {
      success: false,
      error,
    };
  }
}

// ============================================================
// Automated Payment Reminder Email
// ============================================================
// Looks like a normal personal email from the freelancer: their name
// as the sender ("Juned Kazi via DueBlink"), plain readable text, the
// "Pay Now" button only when there's a real link, and a small footer.

function escapeHtml(text: string) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// "Juned Kazi via DueBlink <no-reply@dueblink.com>". Characters that
// could break the From line are removed from the name.
function reminderFrom(fromName?: string) {
  const name = String(fromName || "")
    .replace(/["<>\r\n\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);

  return name
    ? `"${name} via DueBlink" <no-reply@dueblink.com>`
    : EMAIL_FROM;
}

// The facts shown in the small summary box under the message.
export type ReminderSummary = {
  amount: string; // "₹45,000"
  work?: string; // "Website design"
  dueDate?: string; // "20 November 2026"
  daysOverdue?: number; // negative = not due yet
  stage?: string; // before | first | follow-up | final
};

// "20 November 2026 · 7 days overdue" (or "· due today", "· in 3 days").
function summaryDueText(summary: ReminderSummary): string {
  const days = Number(summary.daysOverdue);
  const date = String(summary.dueDate || "").trim();
  if (!Number.isFinite(days)) return date;
  const when =
    days < 0
      ? `in ${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"}`
      : days === 0
        ? "due today"
        : `${days} ${days === 1 ? "day" : "days"} overdue`;
  return date ? `${date} · ${when}` : when.charAt(0).toUpperCase() + when.slice(1);
}

// The reminder email itself (HTML + plain text), shared by both ways
// of sending it: DueBlink's own address (Resend) or the owner's Gmail.
// It stays a plain, personal-looking email (so it lands in Primary,
// not Promotions): the message, then one small clean box with the
// amount, what it's for and the due date, the Pay Now button and the
// "Can't pay today?" link.
export function buildAutomatedReminderContent(opts: {
  subject: string;
  body: string;
  paymentLink?: string;
  // Footer line: "Reply to this email to reach the sender directly"
  // (only when sent from DueBlink's address with a reply-to).
  replyToShown?: boolean;
  replyPageUrl?: string;
  summary?: ReminderSummary;
  // Pro setting: no "Sent with DueBlink" line at the bottom.
  hideBrand?: boolean;
}) {
  const { subject, body, paymentLink, replyToShown, replyPageUrl, summary, hideBrand } = opts;

  // Footer line. Hidden brand: only the reply hint remains (when the
  // email comes from DueBlink's address), or nothing at all.
  const footerText = hideBrand
    ? replyToShown ? "Reply to this email to reach the sender directly." : ""
    : replyToShown ? "Sent with DueBlink. Reply to this email to reach the sender directly." : "Sent with DueBlink.";
  const beforeDue = summary?.stage === "before" || Number(summary?.daysOverdue) < 0;

  // Paragraphs: a blank line starts a new paragraph, a single
  // line break stays a line break (for the sign-off).
  const paragraphs = String(body || "")
    .trim()
    .split(/\n\s*\n/)
    .map((para) => escapeHtml(para.trim()).replace(/\n/g, "<br />"))
    .filter(Boolean)
    .map(
      (para) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#1E293B;">${para}</p>`
    )
    .join("");

  const safePaymentLink =
    typeof paymentLink === "string" &&
    /^https?:\/\//i.test(paymentLink.trim())
      ? paymentLink.trim()
      : "";

  const paymentButton = safePaymentLink
    ? `
      <table border="0" cellpadding="0" cellspacing="0" style="margin:${summary ? "14px 0 0" : "8px 0 20px"};">
        <tr>
          <td style="border-radius:8px;background:#159A9F;">
            <a
              href="${escapeHtml(safePaymentLink)}"
              target="_blank"
              rel="noopener noreferrer"
              style="display:inline-block;padding:11px 22px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;border-radius:8px;"
            >
              Pay Now
            </a>
          </td>
        </tr>
      </table>
    `
    : "";

  const safeReplyPageUrl =
    typeof replyPageUrl === "string" &&
    /^https:\/\/(www\.)?dueblink\.com\/p\/[a-zA-Z0-9]{12}$/.test(replyPageUrl.trim())
      ? replyPageUrl.trim()
      : "";

  // Before the due date it's a softer "Need more time?".
  const replyAsk = beforeDue ? "Need more time?" : "Can't pay today?";
  const replyLinkText = beforeDue ? "Let me know, in one tap" : "Tell me when you can, in one tap";

  // A small, quiet line under the button, so it still reads like a
  // personal email: the client can answer without writing a reply.
  const replyPageLine = safeReplyPageUrl
    ? `<p style="margin:${summary ? "12px 0 0" : `${safePaymentLink ? "0" : "8px"} 0 20px`};font-size:13px;line-height:1.6;color:#475569;">${replyAsk} <a href="${escapeHtml(safeReplyPageUrl)}" target="_blank" rel="noopener noreferrer" style="color:#159A9F;font-weight:700;text-decoration:underline;">${replyLinkText}</a></p>`
    : "";

  // The summary box: three short rows, then the button and the link.
  const summaryRows = summary
    ? [
        ["Amount", escapeHtml(summary.amount), true],
        ...(summary.work ? [["For", escapeHtml(summary.work), false]] : []),
        ...(summary.dueDate || Number.isFinite(Number(summary.daysOverdue))
          ? [["Due", escapeHtml(summaryDueText(summary)), false]]
          : []),
      ]
        .map(
          ([label, value, strong]) => `
            <tr>
              <td style="padding:3px 14px 3px 0;font-size:13px;line-height:1.5;color:#64748B;white-space:nowrap;vertical-align:baseline;width:64px;">${label}</td>
              <td style="padding:3px 0;vertical-align:baseline;font-size:${strong ? "16px" : "14px"};line-height:1.5;color:#0F172A;font-weight:${strong ? "700" : "500"};">${value}</td>
            </tr>`
        )
        .join("")
    : "";

  const summaryBox = summary
    ? `
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:460px;margin:4px 0 8px;border:1px solid #E2E8F0;border-radius:10px;border-collapse:separate;">
        <tr>
          <td style="padding:14px 16px 16px;">
            <table border="0" cellpadding="0" cellspacing="0">${summaryRows}</table>
            ${paymentButton}
            ${replyPageLine}
          </td>
        </tr>
      </table>
    `
    : `${paymentButton}${replyPageLine}`;

  const summaryText = summary
    ? `\n\nAmount: ${summary.amount}${summary.work ? `\nFor: ${summary.work}` : ""}${
        summary.dueDate || Number.isFinite(Number(summary.daysOverdue)) ? `\nDue: ${summaryDueText(summary)}` : ""
      }`
    : "";

  const text = `${String(body || "").trim()}${summaryText}${safePaymentLink ? `\n\nPay here: ${safePaymentLink}` : ""}${safeReplyPageUrl ? `\n\n${replyAsk} ${beforeDue ? "Let me know" : "Tell me when you can"}: ${safeReplyPageUrl}` : ""}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff;">
        <tr>
          <td align="left" style="padding:24px 20px;">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;">
              <tr>
                <td>
                  ${paragraphs}
                  ${summaryBox}
                  ${footerText ? `<p style="margin:28px 0 0;padding-top:14px;border-top:1px solid #F1F5F9;font-size:11px;line-height:1.5;color:#94A3B8;">
                    ${footerText}
                  </p>` : ""}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  return { html, text };
}

export async function sendAutomatedReminderEmail(
  toEmail: string,
  subject: string,
  body: string,
  paymentLink?: string,
  replyTo?: string,
  fromName?: string,
  // The client's Pay or Reply page (answer in one tap).
  replyPageUrl?: string,
  // Amount, what it's for and due date, shown in a small box.
  summary?: ReminderSummary,
  // Pro setting: no "Sent with DueBlink" line.
  hideBrand?: boolean
) {
  try {
    const resend = getResendClient();
    const hasReplyTo = Boolean(replyTo && replyTo.trim());
    const { html, text } = buildAutomatedReminderContent({
      subject,
      body,
      paymentLink,
      replyToShown: hasReplyTo,
      replyPageUrl,
      summary,
      hideBrand,
    });

    const data = await resend.emails.send({
      from: reminderFrom(fromName),
      to: [toEmail],
      ...(hasReplyTo ? { replyTo: replyTo!.trim() } : {}),
      subject,
      // Plain-text copy too: looks personal and helps delivery.
      text,
      html,
    });

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error(
      "Failed to send automated reminder email:",
      error
    );

    return {
      success: false,
      error,
    };
  }
}

// ============================================================
// Owner Payment Status Email
// ============================================================

export type OwnerPaymentStatusItem = {
  clientName: string;
  amount: string;
  paidLink: string;
  notYetLink: string;
};

export async function sendOwnerPaymentStatusEmail(
  toEmail: string,
  items: OwnerPaymentStatusItem[]
) {
  try {
    const resend = getResendClient();

    if (!toEmail || items.length === 0) {
      return {
        success: false,
        error: "Missing owner email or payment status items.",
      };
    }

    const clientRows = items
      .map((item) => {
        const safeClientName = item.clientName
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

        const safeAmount = item.amount
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

        return `
          <div
            style="
              padding:20px 0;
              border-bottom:1px solid #E2E8F0;
            "
          >

            <div
              style="
                font-size:16px;
                font-weight:700;
                color:#0F172A;
                margin-bottom:6px;
              "
            >
              ${safeClientName}
            </div>

            <div
              style="
                font-size:14px;
                color:#64748B;
                margin-bottom:16px;
              "
            >
              Outstanding: ${safeAmount}
            </div>

            <table
              border="0"
              cellpadding="0"
              cellspacing="0"
            >
              <tr>

                <td
                  style="
                    border-radius:8px;
                    background:#159A9F;
                  "
                >
                  <a
                    href="${item.paidLink}"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="
                      display:inline-block;
                      padding:11px 16px;
                      color:#ffffff;
                      text-decoration:none;
                      font-size:13px;
                      font-weight:700;
                      border-radius:8px;
                    "
                  >
                    ✓ Yes, Paid
                  </a>
                </td>

                <td style="width:10px;"></td>

                <td
                  style="
                    border-radius:8px;
                    background:#F1F5F9;
                    border:1px solid #E2E8F0;
                  "
                >
                  <a
                    href="${item.notYetLink}"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="
                      display:inline-block;
                      padding:11px 16px;
                      color:#334155;
                      text-decoration:none;
                      font-size:13px;
                      font-weight:700;
                      border-radius:8px;
                    "
                  >
                    Not Yet
                  </a>
                </td>

              </tr>
            </table>

          </div>
        `;
      })
      .join("");

    const data = await resend.emails.send({
      from: EMAIL_FROM,
      to: [toEmail],
      subject:
        items.length === 1
          ? `Payment status — ${items[0].clientName}`
          : `DueBlink — Payment status for ${items.length} clients`,

      html: `
        <!DOCTYPE html>
        <html lang="en">

        <head>
          <meta charset="utf-8">

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          >

          <title>DueBlink Payment Status</title>
        </head>

        <body
          style="
            margin:0;
            padding:0;
            background-color:#F8FAFC;
            font-family:-apple-system,BlinkMacSystemFont,
            'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
            color:#0F172A;
          "
        >

          <table
            border="0"
            cellpadding="0"
            cellspacing="0"
            width="100%"
            style="
              background-color:#F8FAFC;
              padding:32px 12px;
            "
          >

            <tr>
              <td align="center">

                <table
                  border="0"
                  cellpadding="0"
                  cellspacing="0"
                  width="100%"
                  style="
                    max-width:620px;
                    background-color:#ffffff;
                    border-radius:24px;
                    overflow:hidden;
                    border:1px solid #E2E8F0;
                  "
                >

                  <!-- HEADER -->

                  <tr>
                    <td
                      style="
                        padding:28px 36px 20px;
                        background-color:#ffffff;
                        border-bottom:1px solid #F1F5F9;
                      "
                    >

                      <a
                        href="https://dueblink.com/"
                        target="_blank"
                        style="
                          text-decoration:none;
                          display:inline-block;
                        "
                      >

                        <img
                          src="https://dueblink.com/logo.png"
                          alt="DueBlink Logo"
                          width="130"
                          style="
                            display:block;
                            width:130px;
                            height:auto;
                            border:0;
                          "
                        />

                      </a>

                    </td>
                  </tr>

                  <!-- BODY -->

                  <tr>
                    <td
                      style="
                        padding:40px 36px 36px;
                      "
                    >

                      <h1
                        style="
                          margin:0 0 12px;
                          font-size:24px;
                          line-height:1.3;
                          font-weight:800;
                          color:#0F172A;
                        "
                      >
                        Payment status
                      </h1>

                      <p
                        style="
                          margin:0 0 20px;
                          font-size:15px;
                          line-height:1.6;
                          color:#475569;
                        "
                      >
                        Did these clients pay their outstanding
                        invoices?
                      </p>

                      ${clientRows}

                      <p
                        style="
                          margin:24px 0 0;
                          font-size:12px;
                          line-height:1.6;
                          color:#94A3B8;
                        "
                      >
                        You can also update payment status from
                        your DueBlink dashboard.
                      </p>

                    </td>
                  </tr>

                  <!-- FOOTER -->

                  <tr>
                    <td
                      align="center"
                      style="
                        padding:24px 36px;
                        background:#F8FAFC;
                        border-top:1px solid #F1F5F9;
                      "
                    >

                      <p
                        style="
                          font-size:11px;
                          color:#94A3B8;
                          margin:0;
                        "
                      >
                        Sent by DueBlink.
                      </p>

                    </td>
                  </tr>

                </table>

              </td>
            </tr>

          </table>

        </body>

        </html>
      `,
    });

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error(
      "Failed to send owner payment status email:",
      error
    );

    return {
      success: false,
      error,
    };
  }
}
// ============================================================
// Pro Ending Soon Email (sent 3 days before Pro ends)
// ============================================================

export async function sendProExpiryReminderEmail(
  toEmail: string,
  userName: string,
  endsOn: string
) {
  try {
    const resend = getResendClient();

    const displayName = (userName || "there")
      .trim()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    const data = await resend.emails.send({
      from: EMAIL_FROM,
      to: [toEmail],

      subject: `Your DueBlink Pro ends on ${endsOn}`,

      html: `
        <!DOCTYPE html>
        <html lang="en">

        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Your DueBlink Pro ends soon</title>
        </head>

        <body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">

          <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F8FAFC;padding:32px 12px;">
            <tr>
              <td align="center">

                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:620px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #E2E8F0;">

                  <!-- HEADER -->
                  <tr>
                    <td style="padding:28px 36px 20px;background-color:#ffffff;border-bottom:1px solid #F1F5F9;">
                      <a href="https://dueblink.com/" target="_blank" style="text-decoration:none;display:inline-block;">
                        <img src="https://dueblink.com/logo.png" alt="DueBlink Logo" width="130" style="display:block;width:130px;height:auto;border:0;" />
                      </a>
                    </td>
                  </tr>

                  <!-- BODY -->
                  <tr>
                    <td style="padding:40px 36px 36px;">

                      <h1 style="margin:0 0 14px;font-size:24px;line-height:1.3;font-weight:800;color:#0F172A;">
                        Your Pro plan ends on ${endsOn}
                      </h1>

                      <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#475569;">
                        Hi ${displayName}, a quick heads-up: your DueBlink Pro plan ends in 3 days.
                      </p>

                      <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:#475569;">
                        After that, automatic reminders to your clients stop and the Blink writer is turned off. Renew now to keep everything running. Renewing early adds time on top, so you won't lose any days.
                      </p>

                      <table border="0" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="border-radius:10px;background-color:#245B92;">
                            <a href="https://dueblink.com/pricing" target="_blank" style="display:inline-block;padding:14px 24px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;border-radius:10px;">
                              Renew Pro
                            </a>
                          </td>
                        </tr>
                      </table>

                    </td>
                  </tr>

                  <!-- FOOTER -->
                  <tr>
                    <td align="center" style="padding:24px 36px;background:#F8FAFC;border-top:1px solid #F1F5F9;">
                      <p style="font-size:11px;color:#94A3B8;margin:0;">
                        © 2026 DueBlink. You're receiving this because you have a DueBlink Pro plan.
                      </p>
                    </td>
                  </tr>

                </table>

              </td>
            </tr>
          </table>

        </body>
        </html>
      `,
    });

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error(
      "Failed to send Pro expiry reminder email:",
      error
    );

    return {
      success: false,
      error,
    };
  }
}

// ============================================================
// Owner alert: a client answered on the Pay or Reply page
// ============================================================

export type ClientReplyType = "promise" | "paid" | "issue";

export async function sendOwnerClientReplyEmail(
  toEmail: string,
  details: {
    clientName: string;
    amountText: string;
    workDescription?: string;
    type: ClientReplyType;
    promisedDateText?: string;
    note?: string;
  }
) {
  try {
    const resend = getResendClient();
    if (!toEmail) return { success: false, error: "Missing owner email." };

    const name = escapeHtml(details.clientName || "Your client");
    const amount = escapeHtml(details.amountText || "");
    const work = details.workDescription ? ` for ${escapeHtml(details.workDescription)}` : "";
    const note = details.note ? escapeHtml(details.note) : "";

    const headline =
      details.type === "promise"
        ? `${name} will pay on ${escapeHtml(details.promisedDateText || "")}`
        : details.type === "paid"
          ? `${name} says they've already paid`
          : `${name} says there's a problem`;

    const nextStep =
      details.type === "promise"
        ? "DueBlink has paused automatic reminders for this client until that date. If the money doesn't arrive, they come back on their own."
        : details.type === "paid"
          ? "Please check your bank or UPI app. If the money is there, mark the client as paid in DueBlink. Automatic reminders are paused until you do."
          : "Automatic reminders are stopped for this client. A quick call usually sorts this out faster than another message.";

    const subjectText =
      details.type === "promise"
        ? `${details.clientName} will pay on ${details.promisedDateText}`
        : details.type === "paid"
          ? `${details.clientName} says they've paid`
          : `${details.clientName} reported a problem with the payment`;

    const data = await resend.emails.send({
      from: EMAIL_FROM,
      to: [toEmail],
      subject: subjectText,
      html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
<div style="max-width:520px;margin:0 auto;padding:32px 20px;">
  <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:28px 24px;">
    <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#20B8BE;text-transform:uppercase;letter-spacing:0.06em;">Client reply</p>
    <h1 style="margin:0 0 10px;font-size:20px;line-height:1.35;color:#0F172A;">${headline}</h1>
    <p style="margin:0 0 18px;font-size:14px;color:#475569;">${amount}${work}</p>
    ${note ? `<div style="margin:0 0 18px;padding:12px 14px;background:#F1F5F9;border-radius:10px;font-size:14px;color:#334155;line-height:1.5;"><strong>Their note:</strong><br>${note}</div>` : ""}
    <p style="margin:0 0 22px;font-size:14px;color:#334155;line-height:1.6;">${nextStep}</p>
    <a href="https://www.dueblink.com/dashboard" style="display:inline-block;background:linear-gradient(to right,#245B92,#20B8BE);background-color:#245B92;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:10px;">Open DueBlink</a>
  </div>
  <p style="margin:16px 0 0;text-align:center;font-size:11px;color:#94A3B8;">Sent by DueBlink because your client used your Pay or Reply link.</p>
</div></body></html>`,
      text: `${subjectText}\n\n${details.amountText}${details.workDescription ? ` for ${details.workDescription}` : ""}\n${details.note ? `\nTheir note: ${details.note}\n` : ""}\n${nextStep}\n\nOpen DueBlink: https://www.dueblink.com/dashboard`,
    });

    return { success: true, data };
  } catch (error) {
    console.error("Client reply email error:", error);
    return { success: false, error };
  }
}
