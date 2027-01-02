import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const data = new URL('data/', root);
const read = (base, file) => readFile(new URL(file, base), 'utf8');
const json = async (base, file) => JSON.parse(await read(base, file));
const src = new URL('src/', root);

// Dùng bản dữ liệu kèm theo repo để dựng lại được cẩm nang sau khi clone.
const flows = await json(data, 'flows.json');
const review = await json(data, 'review.json');
const api = await json(data, 'api.json');
const icons = await json(new URL('assets/icons/', root), 'icons.json');

// Kiểm tra đủ nghiệp vụ, tiêu đề từng bước và liên kết trước khi ghi bản HTML.
const apiIds = new Set(api.map((item) => item.id));
assert.equal(apiIds.size, api.length, 'Trùng mã API');
const workflowRows = (await read(src, 'workflows.txt')).trim().split(/\r?\n/);
const workflows = Object.fromEntries(
    workflowRows.map((line) => {
        const [id, prerequisite, references, troubleshooting, expected] = line
            .split('|')
            .map((part) => part.trim());
        assert(id && prerequisite && troubleshooting && expected, line);
        const apiSteps = references
            .split('/')
            .map((group) => group.trim().split(/\s+/).filter(Boolean));
        assert.equal(apiSteps.length, 3, id);
        assert(
            apiSteps.flat().every((link) => apiIds.has(link)),
            id,
        );
        return [id, { prerequisite, apiSteps, troubleshooting, expected }];
    }),
);
const stepTitles = Object.fromEntries(
    (await read(src, 'step-titles.txt'))
        .trim()
        .split(/\r?\n/)
        .map((line) => {
            const [id, ...titles] = line
                .split('|')
                .map((value) => value.trim());
            assert.equal(titles.length, 3, id);
            return [id, titles];
        }),
);
assert.equal(Object.keys(workflows).length, flows.length);
assert.equal(Object.keys(stepTitles).length, flows.length);
for (const flow of flows) {
    assert(workflows[flow.id] && stepTitles[flow.id], flow.id);
    flow.api = [
        ...new Set([...flow.api, ...workflows[flow.id].apiSteps.flat()]),
    ];
    assert(
        flow.api.every((id) => apiIds.has(id)),
        flow.id,
    );
}

// Nhúng font, ảnh và SVG để file kết quả gửi qua chat vẫn mở được ngoại tuyến.
const adminSrc = await json(src, 'admin-guides.json');
const baseShots =
    'overview period shop filtered rows actions compare audit detail activation nu'.split(
        ' ',
    );
const photoNames = new Set(baseShots);
for (const [id, steps] of Object.entries(adminSrc)) {
    assert(workflows[id], id);
    const flow = flows.find((item) => item.id === id);
    const related = new Set(flow.api);
    for (const step of steps) {
        assert(
            step[6].split(' ').every((link) => apiIds.has(link)),
            id,
        );
        photoNames.add(step[4]);
        for (const link of step[6].split(' ')) related.add(link);
    }
    flow.api = [...related];
}
// Đọc hình minh họa cho nghiệp vụ không có màn hình Admin. Mỗi bước là chuỗi vật và mũi tên xen kẽ,
// mỗi vật ghi dạng kiểu khung/biểu tượng/nhãn. Dừng dựng khi có bước thiếu hình hoặc sai tên biểu tượng.
const frames = 'phone kiosk camera web server paper person shop'.split(' ');
const scenes = Object.fromEntries(
    (await read(src, 'illustrations.txt'))
        .trim()
        .split(/\r?\n/)
        .map((line) => {
            const [id, ...steps] = line.split('|').map((part) => part.trim());
            assert.equal(steps.length, 3, id);
            const drawn = steps.map((step) => {
                const parts = step.split(' > ');
                assert(parts.length % 2 === 1, `${id}: ${step}`);
                return parts.map((part, index) => {
                    if (index % 2) return part;
                    const [frame, icon, label] = part.split('/');
                    assert(
                        frames.includes(frame) &&
                            Object.hasOwn(icons, icon) &&
                            label,
                        `${id}: ${part}`,
                    );
                    return { frame, icon, label };
                });
            });
            return [id, drawn];
        }),
);
// Bốn bài có ảnh viết ngay trong template. Mọi bài còn lại phải có ảnh chụp hoặc hình minh họa, không được chỉ có chữ.
const templateGuides = ['audit', 'reconcile', 'activation', 'reportnu'];
for (const flow of flows)
    assert.equal(
        Boolean(scenes[flow.id]),
        !adminSrc[flow.id] && !templateGuides.includes(flow.id),
        `Bài ${flow.id} thiếu hình hoặc có cả hai loại hình`,
    );
const encode = async (base, file) =>
    (await readFile(new URL(file, base))).toString('base64');
const photos = new URL('assets/screenshots/', root);
const pics = Object.fromEntries(
    await Promise.all(
        [...photoNames].map(async (name) => [
            name,
            'data:image/png;base64,' + (await encode(photos, name + '.png')),
        ]),
    ),
);
// Nhúng tài nguyên trong một file HTML để mở được khi không có mạng.
const font = new URL('assets/fonts/', root);
const fontSource = await read(font, 'geist.css');
const files = [...fontSource.matchAll(/url\(\.\/([^)]+)\)/g)];
let fontCss = fontSource;
for (const [token, file] of files) {
    fontCss = fontCss.replace(
        token,
        'url(data:font/woff2;base64,' + (await encode(font, file)) + ')',
    );
}
const licenses = (
    await Promise.all([
        read(font, 'LICENSE.txt'),
        read(new URL('assets/icons/', root), 'LICENSE.txt'),
    ])
)
    .join('\n\n')
    .replaceAll('--', '—');
const [html, script, progressScript, progressStyles] = await Promise.all([
    read(src, 'template.html'),
    read(src, 'handbook.js'),
    read(src, 'progress.js'),
    read(src, 'progress.css'),
]);
const template = html
    .replace(
        /^[ \t]*<script id="handbook-template-redirect">[\s\S]*?<\/script>\r?\n/m,
        '',
    )
    .replace(/~([A-Za-z0-9]+)~/g, (_, key) => {
        assert(Object.hasOwn(icons, key), 'Thiếu biểu tượng ' + key);
        return icons[key];
    })
    .replace('__SCRIPT__;', () => script)
    .replace('__PROGRESS_SCRIPT__;', () => progressScript)
    .replace('/* __PROGRESS_STYLES__ */', () => progressStyles);
const model = {
    flows,
    api,
    icons,
    pics,
    workflows,
    stepTitles,
    adminGuides: adminSrc,
    scenes,
    review,
};
const output = template
    .replace('__MODEL__', () =>
        JSON.stringify(model).replaceAll('<', '\\u003c'),
    )
    .replace('__FONT__', () => fontCss)
    .replace('</html>', '<!-- ' + licenses + ' -->\n</html>');
const target = process.argv[2] || fileURLToPath(new URL('index.html', root));
await writeFile(target, output);
console.log(
    `Đã dựng ${flows.length} nghiệp vụ, ${photoNames.size} ảnh Admin và ${Object.keys(scenes).length} bài minh họa.`,
);
