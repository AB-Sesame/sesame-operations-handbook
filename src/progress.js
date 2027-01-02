const progressStates = ['6', '1', '0', 'closed'];
const trackerPartStates = {
    ...states,
    2: 'Chờ kiểm thử',
    3: 'Đang vướng',
    4: 'Đã nghiệm thu',
    5: 'Chưa rõ',
    7: 'Cần chốt',
};
const progressMembers = [
    { id: 'lemo', name: 'Lemo', initials: 'LE', trackerPart: 'lemo' },
    { id: 'tin', name: 'Tín', initials: 'TÍ' },
    { id: 'hung', name: 'Hùng', initials: 'HÙ' },
    { id: 'truong', name: 'Trường', initials: 'TR' },
    { id: 'anh-son', name: 'Anh Sơn', initials: 'SƠ' },
    { id: 'james', name: 'James', initials: 'JA' },
];

// Tracker tách nhiều đầu mối bằng dấu phẩy hoặc dấu chấm giữa.
function splitOwners(value) {
    return value.split(/[,·]/).map((owner) => owner.trim());
}

// Một người có thể xuất hiện trong danh sách phụ trách hoặc chỉ ở bước bàn giao.
// Gom theo nghiệp vụ để một người luôn có tối đa một lượt đếm trên mỗi nghiệp vụ.
const progressEntries = flows.map((flow) => {
    const tasks = Object.values(flow.parts).flatMap(
        (part) => part.missing || [],
    );
    return { flow, owners: splitOwners(flow.people), tasks };
});

let selectedMemberId = '';

// Nghiệp vụ liên quan gồm cả người tham gia và người được giao mục bàn giao.
function memberProgress(member) {
    const entries = member
        ? progressEntries.filter(
              ({ owners, tasks }) =>
                  owners.includes(member.name) ||
                  tasks.some(({ who }) =>
                      splitOwners(who).includes(member.name),
                  ),
          )
        : progressEntries;
    const tasks = entries.flatMap(({ flow, tasks }) => {
        if (flow.archived) return [];
        return tasks
            .filter(
                ({ who }) => !member || splitOwners(who).includes(member.name),
            )
            .map((task) => ({ ...task, flow }));
    });
    return { member, entries, tasks };
}

// Dữ liệu tracker là bản chụp tĩnh, nên danh sách bên trái và phần chi tiết dùng chung kết quả thống kê.
const teamScopes = new Map([
    ['', memberProgress()],
    ...progressMembers.map((member) => [member.id, memberProgress(member)]),
]);

// Trả về các trạng thái theo đúng thứ tự dùng chung cho thanh màu và chú giải.
function progressCounts(list) {
    return progressStates.map((status) => ({
        status,
        count: list.filter((flow) => state(flow) === status).length,
    }));
}

// Chỉ dùng trạng thái riêng khi tracker có phạm vi riêng cho thành viên đó.
// Các mục không có phân công cho phạm vi này không lọt vào thanh tiến độ cá nhân.
function partProgressCounts(entries, trackerPart) {
    const totals = new Map();
    for (const { flow } of entries) {
        const part = flow.parts[trackerPart];
        if (!part) continue;
        const status = flow.archived ? 'closed' : String(part.state);
        totals.set(status, (totals.get(status) ?? 0) + 1);
    }
    return ['6', '4', '1', '2', '3', '7', '0', '5', 'closed']
        .filter((status) => totals.has(status))
        .map((status) => ({ status, count: totals.get(status) }));
}

// Mỗi đoạn dùng chính số nghiệp vụ làm tỷ lệ. Chú giải đi kèm đọc được cả khi không thấy màu.
function progressTrack(counts) {
    return `<div class="progress-track" aria-hidden="true">${counts
        .filter(({ count }) => count > 0)
        .map(
            ({ status, count }) =>
                `<span data-status="${status}" style="flex: ${count}"></span>`,
        )
        .join('')}</div>`;
}

// Đặt tóm tắt dự án ở đầu trang; chọn một trạng thái sẽ mở thư viện đã lọc.
function progressHero() {
    const counts = progressCounts(flows);
    return `
        <div class="progress-intro">
            <h1>Tiến độ dự án</h1>
            <p>Theo dõi phần việc của từng thành viên và tra cứu cách vận hành hệ thống Sesame.</p>
            <div class="progress-intro-actions">
                <button class="progress-primary" data-act="jump-library">${ic('BookOpen')} Mở thư viện ${ic('ArrowRight')}</button>
                <span>${ic('CalendarDays')} Đối chiếu ${esc(review.date)}</span>
            </div>
        </div>
        <div class="progress-overview" aria-label="Tiến độ toàn dự án">
            <div class="progress-overview-heading">
                <span>${ic('ChartNoAxesCombined')} Tiến độ toàn dự án</span>
                <small>${flows.length} nghiệp vụ</small>
            </div>
            ${progressTrack(counts)}
            <div class="progress-overview-stats">
                ${counts
                    .map(
                        ({ status, count }) => `
                    <button data-act="overview-${status}" data-status="${status}">
                        <strong>${count}</strong><span>${states[status]}</span>
                    </button>`,
                    )
                    .join('')}
            </div>
        </div>`;
}

// Hiện đầu việc được tracker giao kèm liên kết tới nghiệp vụ và điều kiện đang chờ.
function progressTask(task) {
    return `<li><a href="#${esc(task.flow.id)}" class="progress-task">
        <span class="progress-task-icon">${ic(symbols[task.flow.g])}</span>
        <span class="progress-task-copy">
            <small>${esc(task.flow.name)} · ${esc(task.who)}</small>
            <strong>${esc(task.what)}</strong>
            ${task.wait ? `<span class="progress-wait">${ic('Clock')} ${esc(task.wait)}</span>` : ''}
        </span>
        ${ic('ArrowRight')}
    </a></li>`;
}

// Luôn để lộ vài việc đầu tiên, cho phép mở phần còn lại tại chỗ khi cần tra cứu.
function progressTaskList(tasks) {
    const previewCount = 3;
    if (!tasks.length)
        return '<p class="progress-empty">Tracker chưa ghi đầu việc bàn giao cho thành viên này.</p>';
    return `<ul class="progress-tasks">${tasks.slice(0, previewCount).map(progressTask).join('')}</ul>
        ${
            tasks.length > previewCount
                ? `
            <details class="progress-more">
                <summary>Xem ${tasks.length - previewCount} đầu việc còn lại</summary>
                <ul class="progress-tasks">${tasks.slice(previewCount).map(progressTask).join('')}</ul>
            </details>`
                : ''
        }`;
}

// Tách tiến độ phần được phân công khỏi danh mục nghiệp vụ mà thành viên có tham gia.
// Việc có nhiều đầu mối hoặc có điều kiện chờ vẫn xuất hiện trong danh sách theo dõi.
function teamPanel({ member, entries, tasks }) {
    const trackerPart = member?.trackerPart;
    const counts = trackerPart
        ? partProgressCounts(entries, trackerPart)
        : progressCounts(entries.map(({ flow }) => flow));
    const breakdownLabel = trackerPart
        ? `Tiến độ phần ${member.name} theo tracker`
        : 'Trạng thái nghiệp vụ liên quan';
    const sharedCount = tasks.filter(
        ({ who }) => splitOwners(who).length > 1,
    ).length;
    const waitingCount = tasks.filter(({ wait }) => wait?.trim()).length;
    return `
        <section class="team-progress" aria-labelledby="team-heading">
            <div class="progress-section-heading">
                <div>
                    <h2 id="team-heading">Tiến độ theo thành viên</h2>
                    <p>Chọn thành viên để xem nghiệp vụ liên quan và việc cần bàn giao.</p>
                </div>
            </div>
            <div class="progress-board">
                <div class="progress-roster" role="group" aria-label="Chọn thành viên">
                    <button data-act="member-" aria-pressed="${!member}">
                        <span class="progress-avatar">${ic('Users')}</span><b>Cả đội</b>
                        ${ic('ChevronRight')}
                    </button>
                    ${progressMembers
                        .map(
                            ({ id, name, initials }) => `
                        <button data-act="member-${id}" aria-pressed="${member?.id === id}">
                            <span class="progress-avatar" data-owner="${id}" aria-hidden="true">${initials}</span>
                            <b>${name}</b><small class="progress-roster-count">${teamScopes.get(id).tasks.length} mục</small>${ic('ChevronRight')}
                        </button>`,
                        )
                        .join('')}
                </div>
                <div class="progress-team-detail">
                    <div class="progress-team-header">
                        <div>
                            <h3>${member ? member.name : 'Tổng quan cả đội'}</h3>
                            <p>${entries.length} nghiệp vụ ${member ? 'có tham gia' : 'toàn dự án'}</p>
                        </div>
                        <button class="progress-link" data-act="jump-library">Xem nghiệp vụ ${ic('ArrowRight')}</button>
                    </div>
                    <div class="progress-breakdown" aria-label="${breakdownLabel}">
                        <small>${breakdownLabel}</small>
                        ${progressTrack(counts)}
                        <ul>${counts
                            .map(
                                ({ status, count }) => `
                            <li data-status="${status}"><i></i><strong>${count}</strong> ${trackerPartStates[status]}</li>`,
                            )
                            .join('')}
                        </ul>
                    </div>
                    <h4 class="progress-task-heading">${ic('ListTodo')} ${tasks.length} mục theo dõi</h4>
                    ${member && tasks.length ? `<p class="muted progress-follow-up">${tasks.length - sharedCount} giao riêng · ${sharedCount} phối hợp. ${waitingCount} mục có điều kiện chờ.</p>` : ''}
                    ${progressTaskList(tasks)}
                </div>
            </div>
        </section>`;
}

// Hiện nghiệp vụ có ảnh đúng với phạm vi lọc. Bài hướng dẫn đối soát là đại diện có ảnh của mục reconcile.
function imageGuideFor(flow) {
    if (flow.id === 'reconcile') return sample;
    return special[flow.id] ? flow : null;
}

// Giữ thẻ và bộ lọc đồng nhất giữa danh mục tổng thể và danh mục mỗi người.
function libraryCatalog({ member, entries }) {
    const relevant = entries.map(({ flow }) => flow);
    const images = relevant.map(imageGuideFor).filter(Boolean);
    const list =
        filter === 'images'
            ? images
            : relevant.filter((flow) => !filter || state(flow) === filter);
    const filters = [
        { status: '', count: relevant.length },
        ...progressCounts(relevant),
        { status: 'images', count: images.length },
    ];
    return `<section class="progress-library" aria-labelledby="library-heading">
        <div class="progress-section-heading">
            <div>
                <h2 id="library-heading" tabindex="-1">Thư viện nghiệp vụ</h2>
                <p>${member ? `Nghiệp vụ liên quan đến ${member.name}` : `${names.length} nhóm nghiệp vụ`}</p>
            </div>
            <span class="progress-results" role="status">${list.length} bài</span>
        </div>
        <div class="filters" role="group" aria-label="Lọc thư viện">
            ${filters
                .map(
                    ({ status, count }) => `
                <button data-act="filter${status}" class="${status === filter ? 'on' : ''}" aria-pressed="${status === filter}">
                    ${states[status] || (status === 'images' ? 'Có ảnh' : 'Tất cả')}
                    <span>${count}</span>
                </button>`,
                )
                .join('')}
        </div>
        ${
            list.length
                ? `<div class="cards progress-cards">
            ${list
                .map(
                    (flow) => `
                <a href="#${esc(flow.id)}">
                    <span class="progress-card-top">
                        <span class="progress-card-icon">${ic(symbols[flow.g])}</span>
                        <span class="progress-tag" data-status="${state(flow)}">${states[state(flow)]}</span>
                    </span>
                    <span class="progress-card-name"><small>${names[flow.g]}</small><b>${esc(flow.name)}</b></span>
                    <span class="progress-card-meta"><small>${ic('Braces')} ${flow.api.length} API</small>${ic('ArrowRight')}</span>
                </a>`,
                )
                .join('')}
        </div>`
                : '<p class="progress-empty">Không có nghiệp vụ khớp bộ lọc.</p>'
        }
    </section>`;
}

// Dựng dashboard và danh mục từ cùng một bản chụp trạng thái của tracker.
function libraryPage() {
    const scope = teamScopes.get(selectedMemberId);
    $('content').innerHTML = teamPanel(scope) + libraryCatalog(scope);
}

// Đưa người đọc tới danh mục và giữ điều hướng bàn phím ở đầu phần vừa mở.
function jumpToLibrary() {
    const heading = $('library-heading');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
}

// Áp dụng lọc trong trang chủ, giữ focus ở đúng nút sau khi vẽ lại phần nội dung.
function handleProgressAction(action) {
    if (action === 'jump-library') {
        jumpToLibrary();
        return true;
    }
    if (action.startsWith('member-')) {
        selectedMemberId = action.slice(7);
        filter = '';
    } else if (action.startsWith('overview-')) {
        selectedMemberId = '';
        filter = action.slice(9);
    } else if (action.startsWith('filter')) {
        filter = action.slice(6);
    } else {
        return false;
    }
    libraryPage();
    if (action.startsWith('overview-')) jumpToLibrary();
    else
        document
            .querySelector(`[data-act="${action}"]`)
            ?.focus({ preventScroll: true });
    return true;
}
