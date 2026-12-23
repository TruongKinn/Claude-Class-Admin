/**
 * Danh sách của chủ lớp theo thiết kế: máy tính là bảng nhiều cột, điện thoại là thẻ rời.
 * Mỗi .row gồm: .avatar (tùy chọn), .name, .sub, .mark (tùy chọn), .actions.
 */
export const OWNER_TABLE = `
  .table .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(0, 1.3fr) 120px minmax(0, 1.8fr);
    grid-template-areas: 'av name sub mark act';
    align-items: center;
    gap: 0;
    padding: 12px 18px;
  }
  .table .avatar { grid-area: av; margin-right: 10px; }
  .table .name { grid-area: name; font-size: 14px; margin-right: 14px; }
  .table .sub { grid-area: sub; margin-right: 14px; }
  .table .mark { grid-area: mark; justify-self: start; }
  .table .actions { grid-area: act; justify-content: flex-end; margin-left: 14px; }
  @media (max-width: 860px) {
    .table {
      display: flex;
      flex-direction: column;
      gap: 12px;
      border: 0;
      border-radius: 0;
      background: none;
      overflow: visible;
    }
    .table .row {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: 'av name mark' 'av sub mark' 'act act act';
      padding: 14px;
      border: 1px solid var(--line);
      border-radius: var(--r);
      background: var(--surface);
    }
    .table .name { font-size: 15px; margin-right: 0; }
    .table .sub { margin-right: 0; }
    .table .mark { justify-self: end; margin-left: 10px; }
    .table .actions { justify-content: flex-start; margin: 10px 0 0; }
    .table .actions:empty { display: none; }
  }
`;
