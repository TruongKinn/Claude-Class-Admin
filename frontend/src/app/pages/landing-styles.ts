/** Kiểu chữ và khung dùng chung cho các phần của trang giới thiệu. */
export const DISPLAY = `'Bricolage Grotesque', 'Be Vietnam Pro', sans-serif`;

export const SECTION = `
  :host {
    display: block;
  }
  .wrap {
    width: 100%;
    max-width: 1160px;
    margin: 0 auto;
    padding: 88px 24px;
    display: flex;
    flex-direction: column;
    gap: 32px;
  }
  .title {
    font-family: ${DISPLAY};
    font-size: clamp(30px, 4vw, 46px);
    line-height: 1.12;
    font-weight: 800;
    letter-spacing: -0.01em;
    text-wrap: balance;
  }
  .lead {
    max-width: 56ch;
    font-size: 17px;
    line-height: 1.65;
    color: var(--muted);
  }
  @media (max-width: 640px) {
    .wrap {
      padding-top: 56px;
      padding-bottom: 56px;
    }
  }
`;

export const CTA = `
  .btn.cta {
    min-height: 48px;
    padding: 0 22px;
    border-radius: 14px;
    font-size: 15px;
    white-space: normal;
    text-align: center;
    cursor: pointer;
  }
`;
