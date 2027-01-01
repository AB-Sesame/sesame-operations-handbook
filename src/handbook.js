// Vẽ hình minh họa của một bước từ các khung thiết bị và mũi tên. Bài có ảnh chụp thì không có hình, trả chuỗi rỗng.
// Chú thích ghi rõ đây là hình vẽ để không ai nhầm với màn hình đang chạy.
function scene(index) {
    const parts = scenes[f.id]?.[index];
    if (!parts) return '';
    const drawing = parts
        .map((part) =>
            // Chữ nối hai vật ngang hàng không có mũi tên, để không bị đọc thành bước trước, bước sau.
            ['và', 'hoặc', 'khác với', 'trừ'].includes(part)
                ? '<span class="scene-arrow"><em>' + part + '</em></span>'
                : typeof part === 'string'
                  ? '<span class="scene-arrow"><small>' +
                    esc(part) +
                    '</small><i></i></span>'
                  : '<span class="scene-node"><span class="frame ' +
                    part.frame +
                    '" aria-hidden="true">' +
                    ic(part.icon) +
                    '</span><b>' +
                    esc(part.label) +
                    '</b></span>',
        )
        .join('');
    return (
        '<figure class="scene"><div class="scene-row">' +
        drawing +
        '</div><figcaption>' +
        (f.state === 0
            ? 'Hình minh họa đề xuất, phần này chưa làm'
            : 'Hình minh họa, không phải màn hình thật') +
        '</figcaption></figure>'
    );
}

// Dựng nội dung từng bước từ tracker và chỉ gắn API đã có trong danh mục của nghiệp vụ.
function workflowSummary() {
    const { prerequisite, apiSteps, troubleshooting, expected } =
        workflows[f.id];
    const linked = ['scan', 'redeem'].includes(f.id);
    const pending = f.state === 0;
    const archived = state(f) === 'closed';
    const preparation = archived ? 'Phạm vi lưu trữ' : 'Trước khi bắt đầu';
    const title = pending ? 'Các bước đề xuất' : 'Các bước nghiệp vụ';
    const outcomes = f.steps.map((action, index) => {
        const references = apiSteps[index];
        return (
            '<section class="box flow-step"><div class="row"><span class="num">BƯỚC 0' +
            (index + 1) +
            '</span><h3>' +
            esc(stepTitles[f.id][index]) +
            '</h3></div><p>' +
            esc(action) +
            '</p>' +
            scene(index) +
            (references.length
                ? '<div class="step-apis">' +
                  references.map(block).join('') +
                  '</div>'
                : '') +
            '</section>'
        );
    });
    const assignments = Object.values(f.parts).flatMap(
        (part) => part.missing || [],
    );
    return (
        (linked
            ? '<a class="related" href="#guide">' +
              ic('Images') +
              ' Xem cách đối soát voucher trên Admin ' +
              ic('ArrowRight') +
              '</a>'
            : '') +
        '<section class="box"><h3>' +
        preparation +
        '</h3><p>' +
        esc(prerequisite) +
        '</p><p><b>Phụ trách</b> · ' +
        esc(f.people) +
        '</p></section>' +
        hint(f.why, 'Tiến độ · ' + states[state(f)]) +
        '<h2 class="content-heading">' +
        title +
        '</h2>' +
        outcomes.join('') +
        '<div class="workflow-notes">' +
        hint(
            expected,
            pending ? 'Tiêu chí nghiệm thu dự kiến' : 'Kết quả cần kiểm tra',
        ) +
        hint(troubleshooting, 'Khi cần xử lý thêm') +
        '</div>' +
        (assignments.length
            ? '<h2 class="content-heading">Bàn giao và phần còn thiếu</h2>' +
              assignments
                  .map(
                      (item) =>
                          '<div class="box"><b>' +
                          esc(item.who) +
                          '</b><p>' +
                          esc(item.what) +
                          '</p><small>' +
                          esc(item.wait) +
                          '</small></div>',
                  )
                  .join('')
            : '')
    );
}

// Đọc trạng thái theo mốc tracker. Số ca được nghiệm thu cần bằng chứng và người xác nhận riêng.
function librarySummary() {
    const counts = ['6', '1', '0', 'closed'].map(
        (status) => flows.filter((item) => state(item) === status).length,
    );
    return (
        '<div class="library-summary">' +
        counts
            .map(
                (count, index) =>
                    '<button data-act="filter' +
                    ['6', '1', '0', 'closed'][index] +
                    '"><strong>' +
                    count +
                    '</strong><span>' +
                    [
                        'Đã làm theo tracker',
                        'Đã làm một phần',
                        'Chưa triển khai',
                        'Đã đóng',
                    ][index] +
                    '</span></button>',
            )
            .join('') +
        '</div><p class="muted status-source">Các số liệu là trạng thái trong tracker. Xem phần tiến độ của từng bài để biết bước còn thiếu và đầu mối tiếp nhận.</p>'
    );
}
