/**
 * 极简 i18n：覆盖应用内所有用户可见文案。
 * 新增语言只需添加一个 Record 即可。
 */
import type { RelocationPresetId, RelocationStorageMode } from '@shared/types';
import type { Lang } from './preferences';

const zh: Record<string, string> = {
  // --- 内部标记 ---
  _lang: 'zh',
  // --- 通用 ---
  appName: 'DevZen',
  settings: '首选项',
  help: '使用说明',
  helpTitle: '在浏览器打开 GitHub 上的使用说明',
  back: '返回',
  cancel: '取消',
  confirm: '确认',
  save: '保存',
  close: '关闭',
  add: '添加',
  remove: '删除',
  reveal: '定位',

  // --- 首页 ---
  homeWelcome: '清理你的 Dev 目录',
  homeTagline: '扫描项目目录，一键清理构建产物，释放磁盘空间。',
  homePathLabel: '扫描目录',
  homeScan: '开始扫描',
  homeTip: '仅清理可恢复的构建产物（node_modules, target, build 等），不会删除源代码。',
  homeHistoryTitle: '你的扫描历史',
  homeHistoryTagline: '点击条目可直接查看上次结果；清理是低频操作，重扫请按需触发。',
  homeView: '查看',
  homeRescan: '重新扫描',
  homeRemove: '从历史中移除',
  homeScanNew: '扫描新目录',
  homeChangeDir: '换个目录',
  homeLoading: '加载中…',
  homeClickToView: '点击查看上次扫描结果',

  // --- 扫描 ---
  scanTitle: '正在扫描你的项目目录…',
  scanDirs: '已扫描目录',
  scanFound: '已发现项目',
  scanPreparing: '准备中…',

  // --- 结果 ---
  tabOverview: '概览',
  tabCleanup: '清理',
  rescanBtn: '重新扫描',
  rescanTitle: '重新扫描当前目录',
  cleanBtn: '清理',
  cleanBtnTitleAll: '清理当前所有项目的可清理目录',
  cleanBtnTitleFiltered: '仅清理当前筛选结果中的可清理目录',
  cleanBtnTitleEmpty: '当前列表没有可清理的目录',
  backToHome: '返回首页',
  backHome: '← 首页',
  backToOverview: '← 概览',
  backToOverviewTitle: '返回概览列表',
  viewToggle: '切换视图',
  viewList: '列表视图',
  viewCard: '卡片视图',
  scannedAtPrefix: '扫描于',

  // --- 清理 ---
  cleanSelected: '清理选中',
  clearSelection: '取消选择',
  selectHint: '勾选要清理的目录后，这里会出现「清理选中」',
  projects: '项目',
  cleanable: '可清理',
  freed: '已释放',
  failed: '个失败',
  selectedDirs: '已选',
  dirs: '个目录',
  cleanEmptyState: '所有项目都很整洁，没有需要清理的构建产物。',
  cleanSummaryPrefix: '个项目有可清理内容 · 共',
  cleanSelectAll: '全选',
  cleanSelectAllTitle: '全选/全取消列表中所有项目的可清理目录',
  selectAllProject: '全选该项目下可清理目录',
  expandCollapse: '展开/收起',
  cleaning: '清理中…',

  // --- 清理进度弹窗 ---
  cleanProgressTitle: '正在清理…',
  cleanDoneTitle: '清理完成',
  cleanProgressCount: '已处理 {n}/{total}',
  cleanItemDeleting: '删除中…',
  cleanReportFreed: '共释放',
  cleanReportSuccess: '成功',
  cleanReportFailed: '失败',
  cleanCancel: '取消清理',
  cleanCanceling: '正在取消…',
  cleanCanceledNote: '已取消，剩余目录未处理。',
  cleanPermTitle: '部分目录因权限被系统拒绝',
  cleanPermHintMac:
    'macOS 出于隐私保护，限制了 App 访问这些目录。请在系统设置的「完全磁盘访问权限」中为 DevZen 打开开关后重试。',
  cleanPermHintOther: '这些目录可能被其他程序占用或权限不足，关闭占用进程后重试。',
  cleanPermOpenSettings: '去开启权限',
  done: '完成',

  // --- 确认弹窗 ---
  confirmTitle: '确认清理',
  confirmMsg: '以下目录将被永久删除，确认继续？',
  confirmBtn: '一键清理',
  confirmViewList: '查看列表',
  confirmDeleteCount: '将删除',
  confirmDirsEstimate: '个目录， 预计释放',
  confirmSafeNote: '仅删除构建产物目录（node_modules、target、build 等），不会动你的源码。',
  confirmLocalWarn: '⚠ 以下项目没有远程备份',
  confirmLocalNote: '本次只会删除这些项目下的构建产物，不会删除项目本身。但请确认你知道自己在做什么。',

  // --- 设置 ---
  settingsTitle: '首选项',
  settingsTheme: '主题',
  settingsLang: '语言',
  themeSystem: '跟随系统',
  themeDark: '深色',
  themeLight: '浅色',
  langZh: '中文',
  langEn: 'English',

  // --- 详情面板 ---
  detailCategory: '分类',
  detailPath: '路径',
  detailEcosystem: '生态',
  detailCleanables: '可清理目录',
  detailMeta: '基本信息',
  detailSource: '来源',
  detailLastModified: '最近修改',
  detailGitStatus: 'Git 状态',
  detailGitDirty: '有未提交的修改',
  detailGitClean: '工作区干净',
  detailGitRefresh: '刷新',
  detailGitRefreshTitle: '重新检测 git 状态（在外部 commit 后可点此同步）',
  detailNoCleanables: '该项目当前没有可清理的构建产物。',
  detailCleanHint: '勾选与清理请回到列表里完成，详情面板只展示信息。',
  detailLaunch: '快速启动',
  detailLaunchEditorPrefix: '用',
  detailLaunchEditorSuffix: '打开',
  detailLaunchTerminalPrefix: '在',
  detailLaunchTerminalSuffix: '中打开',
  detailLaunchSwitch: '切换应用',
  detailLaunchPickEditor: '选择编辑器',
  detailLaunchPickTerminal: '选择终端',
  detailLaunchCustomEditor: '其他应用…',
  detailLaunchCustomEditorPrompt: '输入 macOS 应用名（例如 Visual Studio Code、Qoder、Trae）：',
  detailLaunchCustomTerminalPrompt: '输入 macOS 终端应用名（例如 Terminal、iTerm、Warp）：',
  detailLaunchHint: '点击「切换应用」可换其他编辑器/终端，应用选择按项目记忆。',
  detailLaunchFailed: '打开失败：{err}',
  detailUncategorized: '未分类',
  detailAutoInferred: '（自动推断）',
  detailClearCategory: '清除',
  detailClearCategoryTitle: '清除手动分类，回到自动推断',
  detailNewCategory: '+ 新建分类',
  detailNewCategoryTitle: '新建一个自定义分类',
  detailCategoryPlaceholder: '分类名',
  detailSwitchCategory: '切换到该分类',
  detailDeleteCategoryTitle: '删除该自定义分类',
  detailDeleteCategoryConfirm: '删除自定义分类「{name}」？\n该分类下的项目将回退到自动推断。',
  detailProjectInfo: '项目详情',
  detailTotal: '· 共',

  // --- 筛选 ---
  filterSearch: '搜索项目名或描述…',
  filterCategory: '分类',
  filterEcosystem: '生态',
  filterSource: '来源',
  filterAll: '全部',
  filterLocal: '仅本地',
  filterRemote: '远程',
  filterGithub: 'GitHub',
  filterClear: '清除筛选',
  filterResultCount: '{count} 个项目匹配',
  filterNoResults: '没有匹配的项目，试试调整筛选条件。',
  filterTag: '标签',
  filterDirty: '有修改',
  filterDirtyTitle: '只显示有未提交修改的项目',

  // --- 内置分类名（自定义分类用用户输入原文，不走 i18n） ---
  categoryWork: '工作',
  categoryPersonal: '个人',
  categoryThirdParty: '第三方',
  categoryLocalDraft: '本地草稿',

  // --- 标签 ---
  tagSectionTitle: '标签',
  tagEmpty: '暂无标签',
  tagAdd: '添加标签',
  tagCreate: '新建标签',
  tagPlaceholder: '输入标签名…',
  tagDeleteConfirm: '删除标签「{name}」？所有项目的该标签会被同时移除。',
  tagUntagged: '未标记',

  // --- 概览 ---
  overviewEmpty: '当前目录下没有识别到项目。可以试试在首页换个目录或重新扫描。',
  overviewProjectCount: '个项目',
  overviewViewDetail: '查看详情 / 修改分类',
  overviewDirty: '有修改',
  overviewDirtyTitle: '有未提交的修改',

  // --- 重复项目检测 ---
  duplicateBadge: '重复 ×{count}',
  duplicateBadgeTitle: '发现 {count} 份相同仓库的副本，点击对比',
  duplicateCompareTitle: '重复项目对比',
  duplicateColPath: '路径',
  duplicateColLastCommit: '最后 commit',
  duplicateColLastModified: '最后文件修改',
  duplicateColUnpushed: '未推送 commit',
  duplicateColDirty: '未提交修改',
  duplicateColTotalSize: '项目大小',
  duplicateColCleanableSize: '可清理大小',
  duplicateLoading: '正在加载详细信息…',
  duplicateNone: '无',
  duplicateYes: '有',
  duplicateNo: '无',
  duplicateArchiveThis: '归档此副本',
  duplicateReveal: '在 Finder 中定位',
  duplicateClean: '清理构建产物',
  duplicateSuggestionUnpushed: '「{name}」有 {count} 个未推送的 commit，建议先推送再决定',
  duplicateSuggestionSafe: '「{name}」较新且已同步远程，「{other}」可安全归档',
  duplicateSuggestionNewest: '「{name}」是最新副本（最后 commit {time}），建议保留',
  duplicateSuggestionFreeable: '归档其余副本可释放约 {size} 磁盘空间',
  duplicateSuggestionAllSynced: '所有副本均已同步远程，可放心归档任意旧副本',
  duplicateSuggestionDirtyWarn: '「{name}」有未提交修改，请先处理后再归档',
  duplicateSuggestionDiffBranch: '各副本位于不同分支，可能为有意保留，请谨慎归档',
  duplicateColBranch: '当前分支',
  duplicateClose: '关闭',

  // --- 来源标签 ---
  providerGithub: '来自 GitHub，可重新 clone',
  providerGitlab: '来自 GitLab，可重新 clone',
  providerBitbucket: '来自 Bitbucket，可重新 clone',
  providerGitee: '来自 Gitee，可重新 clone',
  providerCodeup: '来自阿里云 Codeup，可重新 clone',
  providerCoding: '来自腾讯云 Coding，可重新 clone',
  providerUnknown: '有远程备份',
  providerUnknownLabel: '远程仓库',
  localOnly: '仅本地',
  localOnlyTitle: '没有远程备份',
  localOnlyDetailTitle: '没有远程备份，删了就没了',
  ecoUnknown: '未知',

  // --- 归档 / 恢复 ---
  archiveBtn: '归档项目',
  archiveBtnTitle: '安全卸载本地：删 tracked 文件 + node_modules 等，保留 .git 与本地配置',
  archiveBtnLocal: '该项目没有远程备份，无法归档',
  archiveTitle: '归档「{name}」',
  archiveDescClean: '将删除 tracked 源代码和 node_modules / build 等大目录；保留 .git、未跟踪文件和 .env 等本地配置。\n.git 会被重命名为 .git.devzen-archived 以防止误提交（git/IDE 不再识别为活仓库），通过 DevZen 恢复时会自动改回。',
  archiveDescRemote: '远程地址：',
  archiveDirtyTitle: '检测到未保存到远程的内容',
  archiveDirtyHint: '强烈建议先 commit + push 后再归档。如确认知道风险，可强制归档（未跟踪文件会保留，tracked 修改会丢失）。',
  archiveConfirm: '确认归档',
  archiveForceConfirm: '我已知风险，强制归档',
  archiving: '归档中…',
  archiveSuccess: '归档完成，已释放 {size}',
  archiveFailed: '归档失败：{err}',
  archiveChecking: '正在检测项目状态…',
  homeArchivedTitle: '已归档项目',
  homeArchivedTagline: '只删了源代码和构建产物，本地 .git 仍保留（已重命名为 .git.devzen-archived 防误提交），点「恢复」即可离线还原。',
  homeArchivedEmpty: '暂无已归档的项目。',
  homeArchivedRestore: '恢复',
  homeArchivedForget: '忘记',
  homeArchivedForgetTitle: '仅从列表中移除，不影响本地目录',
  homeArchivedMissing: '路径已不存在',
  /** 失效状态下的醒目提示（出现在卡片操作区） */
  archivedMissingHint: '⚠ 项目目录已丢失',
  /** 已冷藏状态：目录不在了但有可用冷备包，可随时恢复 */
  archivedColdHint: '❄ 已冷藏 · 可从冷备包恢复',
  /** 失效状态下的清理动作；语义比「忘记」更直白 */
  archivedRemoveRecord: '移除记录',
  archivedRemoveRecordTitle: '从清单中移除此记录（不影响本地或冷备包）',
  homeArchivedFreed: '释放',
  homeArchivedAt: '归档于',
  homeArchivedEntryTitle: '已归档项目 · {count}',
  homeArchivedEntryHint: '点击查看全部',
  archivesCount: '已归档',
  archivesTotalFreed: '累计释放',
  archivesSearch: '搜索归档项目名或路径…',
  archivesSortBy: '排序',
  archivesSortArchivedAt: '归档时间',
  archivesSortFreed: '释放空间',
  archivesSortName: '项目名',
  archivesSortDesc: '切换为升序',
  archivesSortAsc: '切换为降序',
  archivesNoMatch: '没有匹配的归档项目。',
  restoreSuccess: '恢复完成',
  restoreFailed: '恢复失败：{err}',
  restoreHintsTitle: '建议接下来执行：',
  restoreHintsRevealHint: '点击「定位」可在 Finder 中打开该项目目录。',
  restoring: '恢复中…',
  restoreCancel: '关闭',
  forgetConfirm: '从列表中移除该归档记录？该操作不会动你的本地文件。',

  // --- 冷备包（bundle） ---
  bundleSettingsTitle: '冷备包备份目录',
  bundleSettingsDesc: '已归档项目可以压缩为单个 .tar.gz 冷备包，统一存放在此目录。',
  bundleSettingsNotSet: '尚未设置',
  bundleSettingsPick: '选择目录…',
  bundleSettingsChange: '更改…',
  bundleSettingsReveal: '在文件管理器中打开',
  bundleSettingsWarn: '备份包含 .env 等当地配置与源码，请勿上传到公共云盘。',
  bundleSettingsDefaultHint: '推荐默认路径：',
  bundleSettingsMigrateConfirm:
    '切换备份目录并搬移旧冷备包？\n\n有 {count} 个冷备包（{size}）不在新目录内。\n\n· 确定：复制到新目录 → sha256 校验 → 删除旧文件（跨盘时较慢）\n· 取消：只切换目录，旧包留在原处，仍可正常校验与恢复',
  bundleSettingsMigrateBtn: '迁移 {count} 个旧冷备包到此目录',
  bundleSettingsMigrateDone:
    '迁移完成：搬移 {moved} 个，重新关联 {repointed} 个，跳过 {skipped} 个（文件已不存在）',
  bundleSettingsMigrateFailedItem: '· {name}：{err}',
  bundleSettingsMigrateFailed: '迁移失败：{err}',
  bundleBtn: '压缩为冷备包',
  bundleBtnTitle: '把已归档项目压缩为 .tar.gz 冷备包，供事后一键恢复',
  bundleBtnDisabledNoBackupDir: '请先在首选项中设置备份目录',
  bundleBtnDisabledMissing: '原项目路径不存在，无法打包',
  bundleAndRemoveBtn: '打包并清空目录',
  bundleAndRemoveTitle: '打 bundle → 二次校验 sha256 → 删除原项目目录。任一步失败都不会调原目录。',
  bundleAndRemoveConfirm:
    '确定打包并清空原目录？\n\n· 先生成冷备包并二次校验 sha256\n· 校验通过后永久删除原项目目录\n\n该操作不可撤销。以后可从冷备包恢复回原路径或新位置。',
  bundleAndRemoveOk: '已打包并清空原目录',
  bundleAndRemoveFailed: '操作失败：{err}',
  bundleProgressTitle: '正在压缩为冷备包…',
  bundleProgressRestoreTitle: '正在从冷备包恢复…',
  bundleProgressMigrateTitle: '正在迁移冷备包…',
  bundleProgressBytes: '{processed} / {total}',
  bundleProgressEntry: '当前：{path}',
  bundleSuccess: '冷备包生成完成',
  bundleFailed: '打包失败：{err}',
  bundleListEmpty: '该项目还没有冷备包',
  bundleListToggleShow: '查看冷备包 · {count}',
  bundleListToggleHide: '折叠冷备包',
  bundleDialogTitle: '{name} · 冷备包',
  bundleItemSize: '包大小',
  bundleItemBundledAt: '打包于',
  bundleItemSha256: 'sha256',
  bundleItemRestore: '恢复…',
  bundleItemReveal: '定位冷备包',
  bundleItemDelete: '删除冷备包',
  bundleItemMissing: '包文件丢失',
  bundleItemVerify: '校验完整性',
  bundleVerifyOk: 'sha256 校验通过，冷备包完整',
  bundleVerifyFail: 'sha256 校验失败：{err}',
  bundleDeleteConfirm: '删除冷备包「{name}」？该操作不可恢复。',
  bundleOrphanTitle: '孤立冷备包（原归档记录已丢失）',
  bundleOrphanEmpty: '',
  restoreBundleDialogTitle: '从冷备包恢复',
  restoreBundleSourceLabel: '冷备包',
  restoreBundleOriginalLabel: '原始路径',
  restoreBundleTargetLabel: '恢复到',
  restoreBundleUseOriginal: '使用原始路径',
  restoreBundlePickOther: '选其他位置…',
  restoreBundleHint: '目标路径必须为空目录或尚不存在。',
  restoreBundleConfirm: '开始恢复',
  restoreBundleSuccess: '恢复完成',
  restoreBundleFailed: '恢复失败：{err}',
  restoreBundleVerifying: '正在校验 sha256…',

  // --- 冷区腾挪（relocation） ---
  coldTitle: '冷区腾挪',
  coldTagline: '把暂时不用的目录搬到外接盘，需要时一键恢复到原位置。',
  coldRelocateBtn: '腾挪目录…',
  coldRefresh: '刷新',
  coldStorageDirLabel: '冷区目录',
  coldNotSetTitle: '尚未设置冷区目录',
  coldNotSetDesc: '请先选择外接盘上的一个目录，再开始腾挪。',
  coldGoSettings: '前往设置',
  coldSettingsChange: '更改目录…',
  coldOnline: '已连接',
  coldOffline: '外接盘未连接或目录不可访问',
  coldFree: '可用',
  coldInternalWarn: '注意：冷区当前在内置盘上，腾挪不会释放主盘空间。',
  coldCount: '条目',
  coldTotalSize: '合计体积',
  coldPresetsTitle: '常见开发目录',
  coldPresetsEmpty: '未检测到常见的开发目录缓存。',
  coldPresetCustom: '选择其他目录…',
  coldPresetCustomDesc: '预设里没有的目录，自己选',
  coldPresetRelocated: '已腾挪',
  coldRecordsTitle: '冷区条目',
  coldEmpty: '冷区还没有任何条目。点击右上角「腾挪目录…」开始。',
  coldStatusAvailable: '在冷区',
  coldStatusOffline: '外接盘未连接',
  coldStatusRestored: '已恢复',
  coldStatusLost: '副本已丢失',
  coldStatusLinked: '已外置运行',
  coldStatusLinkMissing: '软链接缺失',
  coldLinkedTitle: '应用已搬到外接盘，原位置是软链接；外接盘连接时可正常打开。',
  coldLinkMissingTitle: '原位置没有指向冷区副本的软链接，应用打不开；可「恢复」搬回原位。',
  coldRelocatedAt: '腾挪于',
  coldRestoredAt: '恢复于',
  coldBusy: '处理中…',
  coldOriginalExists: '原目录删除未完成',
  coldOriginalExistsTitle: '副本已写入冷区并校验通过，但原目录没能删干净',
  coldRetryRemove: '重试删除原目录',
  coldRetryRemoveConfirm: '再次尝试删除原目录？只有在冷区副本存在时才会执行。',
  coldRetryRemoveOk: '原目录已删除',
  coldRetryRemoveFailed: '删除原目录失败：{err}',
  coldVerify: '校验副本',
  coldVerifyOk: '副本校验通过，完整无损',
  coldVerifyFail: '副本校验失败：{err}',
  coldDeleteCopy: '删除副本',
  coldDeleteCopyConfirm: '删除冷区副本「{name}」？该操作不可恢复。',
  coldDeleteCopyLinkNote: '原位置的软链接会一并删除，应用将无法打开。',
  coldDeleteCopyForceConfirm:
    '原目录已不存在，这是当前唯一的一份数据。\n\n确定要永久删除冷区副本「{name}」吗？',
  coldDeleteCopyFailed: '删除失败：{err}',
  coldForget: '忘记',
  coldForgetConfirm: '仅移除这条记录，不改动任何文件。',
  coldRestoreAgain: '再次恢复…',
  relocateDialogTitle: '腾挪目录到冷区',
  relocateSourceLabel: '源目录',
  relocatePickDir: '选择目录…',
  relocateReveal: '在 Finder 中查看',
  relocationImpactTitle: '搬走后的影响',
  relocationImpactCache: '纯缓存',
  relocationImpactUnavailable: '恢复前不可用',
  relocationImpactData: '含不可再生的数据',
  relocationImpactLinked: '外接盘连接时可用',
  relocationImpactQuitNote: '腾挪前先退出正在使用这个目录的程序（IDE、构建进程、包管理器等）。',
  relocationImpactAppSubject: '这是应用程序（{app}）。',
  relocationImpactAppDirSubject: '这是应用目录。',
  relocationImpactAppCold: '搬走后它无法启动：启动台与聚焦搜索找不到它，Cocos Dashboard、Unity Hub 这类启动器会提示找不到该版本。需要时从冷区恢复，路径不变、不用重装。',
  relocationImpactAppLink: '整目录移到外接盘，原位置留一个软链接，应用照原路径打开；外接盘未连接时打不开（不丢数据），插上即恢复。',
  relocateModeLabel: '存储形态',
  relocateModeTar: 'tar 打包（推荐）',
  relocateModeTarDesc: '完整保留权限、xattr、符号链接与硬链接，恢复时逐项校验。',
  relocateModeRaw: '直接移动（不打包）',
  relocateModeRawDesc: '按原样复制目录，可直接浏览；exFAT 盘会丢失符号链接与部分元数据。',
  relocateModeLink: '外置运行（原位留软链接）',
  relocateModeLinkDesc: '整目录移到外接盘，原位置留一个软链接：盘连接时应用照常打开，未连接时打不开（不丢数据）。仅限 /Applications、~/Applications 下的应用目录。',
  relocateNoColdDir: '尚未设置冷区目录。',
  relocateChecking: '正在检查源目录与冷区…',
  relocateSizeLabel: '体积',
  relocateEntriesLabel: '条目',
  relocateColdVolumeLabel: '冷区卷',
  relocateInsufficientSpace: '冷区剩余空间不足：需要约 {size}，当前可用 {free}。',
  relocateWarningsTitle: '请注意',
  relocateIrreplaceableWarn: '该目录里有丢了就无法重建的内容，请确认冷区磁盘可靠或另有备份。',
  relocateAck: '我已了解上述风险',
  relocateFlowNote: '流程：统计源目录 → 写入冷区副本 → 回读校验 → 删除原目录。任一步失败都不会触碰原目录。',
  relocateFlowNoteLink: '流程：统计源目录 → 写入冷区副本 → 回读校验 → 删除原目录 → 原位创建软链接。任一步失败都不会触碰原目录。',
  relocateConfirm: '开始腾挪',
  relocateRunning: '正在腾挪…',
  relocateDoneWarning: '副本已写入冷区，但原目录删除未完成：{err}\n可在冷区列表中「重试删除原目录」。',
  relocateDoneLinkWarning: '副本已写入冷区，但原位软链接未能创建：{err}\n应用暂时打不开，可在冷区列表中「恢复」搬回原位。',
  restoreRelocationTitle: '从冷区恢复',
  restoreRelocationCopyLabel: '冷区副本',
  restoreRelocationKeepCopy: '恢复后保留冷区副本（默认校验通过后删除）',
  restoreRelocationConfirm: '开始恢复',
  restoreRelocationRunning: '正在恢复…',
  restoreRelocationSuccess: '已恢复到：{path}\n冷区副本与记录已删除。',
  restoreRelocationSuccessKept: '已恢复到：{path}\n冷区副本已保留。',
  restoreRelocationFailed: '恢复失败：{err}',
  restoreRelocationLinkNote: '恢复后原位置的软链接会被真实目录替换，应用回到内置盘。',
  relocationProgressTitle: '正在腾挪到冷区…',
  relocationProgressRestoreTitle: '正在从冷区恢复…',
  relocationPhaseScan: '正在统计源目录…',
  relocationPhaseTransfer: '正在写入冷区…',
  relocationPhaseVerify: '正在校验…',
  relocationPhaseRestore: '正在复制到目标目录…',
  relocationPhaseRemoveSource: '正在删除原目录…',
  relocationPhaseRemoveCopy: '正在删除冷区副本…',
  coldSettingsTitle: '冷区目录（外接盘）',
  coldSettingsDesc: '「冷区腾挪」把暂时不用的目录搬到外接盘上的这个目录，需要时一键恢复到原位置。',
  coldSettingsRemapped: '已把 {count} 条腾挪记录改指向新目录。',
  homeColdEntryTitle: '冷区腾挪 · {count}',
  homeColdEntryNone: '冷区腾挪',
  homeColdEntryHint: '查看冷区条目或腾挪新目录'
};

const en: Record<string, string> = {
  _lang: 'en',
  appName: 'DevZen',
  settings: 'Preferences',
  help: 'Help',
  helpTitle: 'Open the user guide on GitHub',
  back: 'Back',
  cancel: 'Cancel',
  confirm: 'Confirm',
  save: 'Save',
  close: 'Close',
  add: 'Add',
  remove: 'Remove',
  reveal: 'Reveal',

  homeWelcome: 'Clean Up Your Dev Directory',
  homeTagline: 'Scan project directories and clean build artifacts to free disk space.',
  homePathLabel: 'Scan dir',
  homeScan: 'Start Scan',
  homeTip: 'Only recoverable build artifacts (node_modules, target, build, etc.) will be cleaned. Source code is never deleted.',
  homeHistoryTitle: 'Scan History',
  homeHistoryTagline: 'Click an entry to view previous results; rescan on demand.',
  homeView: 'View',
  homeRescan: 'Rescan',
  homeRemove: 'Remove from history',
  homeScanNew: 'Scan new directory',
  homeChangeDir: 'Change',
  homeLoading: 'Loading…',
  homeClickToView: 'Click to view last scan results',

  scanTitle: 'Scanning your project directory…',
  scanDirs: 'Dirs scanned',
  scanFound: 'Projects found',
  scanPreparing: 'Preparing…',

  tabOverview: 'Overview',
  tabCleanup: 'Cleanup',
  rescanBtn: 'Rescan',
  rescanTitle: 'Rescan current directory',
  cleanBtn: 'Clean',
  cleanBtnTitleAll: 'Clean cleanable dirs of all projects',
  cleanBtnTitleFiltered: 'Clean only cleanable dirs in the filtered results',
  cleanBtnTitleEmpty: 'No cleanable dirs in current list',
  backToHome: 'Back to home',
  backHome: '← Home',
  backToOverview: '← Overview',
  backToOverviewTitle: 'Back to the overview list',
  viewToggle: 'Switch view',
  viewList: 'List view',
  viewCard: 'Card view',
  scannedAtPrefix: 'Scanned',

  cleanSelected: 'Clean Selected',
  clearSelection: 'Deselect',
  selectHint: 'Select directories to clean, then "Clean Selected" appears here',
  projects: 'Projects',
  cleanable: 'Cleanable',
  freed: 'Freed',
  failed: 'failed',
  selectedDirs: 'Selected',
  dirs: 'dirs',
  cleanEmptyState: 'All projects are clean — no build artifacts to remove.',
  cleanSummaryPrefix: 'projects have cleanable content · total',
  cleanSelectAll: 'Select all',
  cleanSelectAllTitle: 'Select / deselect all cleanable dirs across the list',
  selectAllProject: 'Select all cleanable dirs in this project',
  expandCollapse: 'Expand/Collapse',
  cleaning: 'Cleaning…',

  // --- clean progress dialog ---
  cleanProgressTitle: 'Cleaning…',
  cleanDoneTitle: 'Cleanup Complete',
  cleanProgressCount: 'Processed {n}/{total}',
  cleanItemDeleting: 'Deleting…',
  cleanReportFreed: 'Freed',
  cleanReportSuccess: 'Succeeded',
  cleanReportFailed: 'Failed',
  cleanCancel: 'Cancel',
  cleanCanceling: 'Canceling…',
  cleanCanceledNote: 'Canceled — remaining directories were not processed.',
  cleanPermTitle: 'Some directories were blocked by system permissions',
  cleanPermHintMac:
    'macOS restricts app access to these directories for privacy. Grant DevZen access under "Full Disk Access" in System Settings, then retry.',
  cleanPermHintOther:
    'These directories may be locked by another process or lack permission. Close the process and retry.',
  cleanPermOpenSettings: 'Open Settings',
  done: 'Done',

  confirmTitle: 'Confirm Cleanup',
  confirmMsg: 'The following directories will be permanently deleted. Continue?',
  confirmBtn: 'Clean All',
  confirmViewList: 'View List',
  confirmDeleteCount: 'Will delete',
  confirmDirsEstimate: 'dirs, estimated to free',
  confirmSafeNote: 'Only build artifact directories (node_modules, target, build, etc.) will be deleted. Source code is never touched.',
  confirmLocalWarn: '⚠ The following projects have no remote backup',
  confirmLocalNote: 'Only build artifacts under these projects will be removed, not the projects themselves. Please confirm you know what you are doing.',

  settingsTitle: 'Preferences',
  settingsTheme: 'Theme',
  settingsLang: 'Language',
  themeSystem: 'System',
  themeDark: 'Dark',
  themeLight: 'Light',
  langZh: '中文',
  langEn: 'English',

  detailCategory: 'Category',
  detailPath: 'Path',
  detailEcosystem: 'Ecosystem',
  detailCleanables: 'Cleanable Dirs',
  detailMeta: 'Info',
  detailSource: 'Source',
  detailLastModified: 'Last Modified',
  detailGitStatus: 'Git Status',
  detailGitDirty: 'Uncommitted changes',
  detailGitClean: 'Working tree clean',
  detailGitRefresh: 'Refresh',
  detailGitRefreshTitle: 'Re-check git status (click after committing externally)',
  detailNoCleanables: 'No build artifacts to clean in this project.',
  detailCleanHint: 'To select and clean, go back to the list. This panel is read-only.',
  detailLaunch: 'Quick Launch',
  detailLaunchEditorPrefix: 'Open in',
  detailLaunchEditorSuffix: '',
  detailLaunchTerminalPrefix: 'Open in',
  detailLaunchTerminalSuffix: '',
  detailLaunchSwitch: 'Switch app',
  detailLaunchPickEditor: 'Choose editor',
  detailLaunchPickTerminal: 'Choose terminal',
  detailLaunchCustomEditor: 'Other app…',
  detailLaunchCustomEditorPrompt: 'Enter a macOS app name (e.g. Visual Studio Code, Qoder, Trae):',
  detailLaunchCustomTerminalPrompt: 'Enter a macOS terminal app name (e.g. Terminal, iTerm, Warp):',
  detailLaunchHint: 'Click "Switch app" to choose a different editor/terminal. Selection is remembered per project.',
  detailLaunchFailed: 'Failed to open: {err}',
  detailUncategorized: 'Uncategorized',
  detailAutoInferred: '(auto-inferred)',
  detailClearCategory: 'Clear',
  detailClearCategoryTitle: 'Clear manual category, revert to auto-inference',
  detailNewCategory: '+ New Category',
  detailNewCategoryTitle: 'Create a custom category',
  detailCategoryPlaceholder: 'Category name',
  detailSwitchCategory: 'Switch to this category',
  detailDeleteCategoryTitle: 'Delete this custom category',
  detailDeleteCategoryConfirm: 'Delete custom category "{name}"?\nProjects under it will revert to auto-inference.',
  detailProjectInfo: 'Project Details',
  detailTotal: '· total',

  filterSearch: 'Search by name or description…',
  filterCategory: 'Category',
  filterEcosystem: 'Ecosystem',
  filterSource: 'Source',
  filterAll: 'All',
  filterLocal: 'Local only',
  filterRemote: 'Remote',
  filterGithub: 'GitHub',
  filterClear: 'Clear filters',
  filterResultCount: '{count} projects matched',
  filterNoResults: 'No projects match current filters. Try adjusting.',
  filterTag: 'Tag',
  filterDirty: 'Dirty',
  filterDirtyTitle: 'Show only projects with uncommitted changes',

  // --- Builtin category names ---
  categoryWork: 'Work',
  categoryPersonal: 'Personal',
  categoryThirdParty: 'Third-party',
  categoryLocalDraft: 'Local Draft',

  tagSectionTitle: 'Tags',
  tagEmpty: 'No tags yet',
  tagAdd: 'Add tag',
  tagCreate: 'New tag',
  tagPlaceholder: 'Tag name…',
  tagDeleteConfirm: 'Delete tag "{name}"? It will be removed from all projects.',
  tagUntagged: 'Untagged',

  overviewEmpty: 'No projects found in this directory. Try changing directory or rescanning from the home screen.',
  overviewProjectCount: 'projects',
  overviewViewDetail: 'View details / edit category',
  overviewDirty: 'dirty',
  overviewDirtyTitle: 'Has uncommitted changes',

  // --- Duplicate Detection ---
  duplicateBadge: 'Dup ×{count}',
  duplicateBadgeTitle: 'Found {count} copies of the same repo, click to compare',
  duplicateCompareTitle: 'Duplicate Comparison',
  duplicateColPath: 'Path',
  duplicateColLastCommit: 'Last Commit',
  duplicateColLastModified: 'Last Modified',
  duplicateColUnpushed: 'Unpushed Commits',
  duplicateColDirty: 'Uncommitted Changes',
  duplicateColTotalSize: 'Project Size',
  duplicateColCleanableSize: 'Cleanable Size',
  duplicateLoading: 'Loading details…',
  duplicateNone: 'None',
  duplicateYes: 'Yes',
  duplicateNo: 'No',
  duplicateArchiveThis: 'Archive this copy',
  duplicateReveal: 'Reveal in Finder',
  duplicateClean: 'Clean build artifacts',
  duplicateSuggestionUnpushed: '"{name}" has {count} unpushed commits — push first before deciding',
  duplicateSuggestionSafe: '"{name}" is newer and synced — "{other}" can be safely archived',
  duplicateSuggestionNewest: '"{name}" is the newest copy (last commit {time}) — recommend keeping',
  duplicateSuggestionFreeable: 'Archiving other copies can free up ~{size} of disk space',
  duplicateSuggestionAllSynced: 'All copies are synced with remote — safe to archive any older copy',
  duplicateSuggestionDirtyWarn: '"{name}" has uncommitted changes — handle before archiving',
  duplicateSuggestionDiffBranch: 'Copies are on different branches — likely intentional, archive with caution',
  duplicateColBranch: 'Branch',
  duplicateClose: 'Close',

  providerGithub: 'From GitHub, can re-clone',
  providerGitlab: 'From GitLab, can re-clone',
  providerBitbucket: 'From Bitbucket, can re-clone',
  providerGitee: 'From Gitee, can re-clone',
  providerCodeup: 'From Alibaba Codeup, can re-clone',
  providerCoding: 'From Tencent Coding, can re-clone',
  providerUnknown: 'Has remote backup',
  providerUnknownLabel: 'Remote',
  localOnly: 'Local only',
  localOnlyTitle: 'No remote backup',
  localOnlyDetailTitle: 'No remote backup — gone if deleted',
  ecoUnknown: 'Unknown',

  archiveBtn: 'Archive Project',
  archiveBtnTitle: 'Safe uninstall: remove tracked files + node_modules etc., keep .git and local config',
  archiveBtnLocal: 'No remote backup — cannot archive',
  archiveTitle: 'Archive "{name}"',
  archiveDescClean: 'Tracked source code and big dirs (node_modules / build etc.) will be removed; .git, untracked files and .env etc. will be kept.\n.git will be renamed to .git.devzen-archived to prevent accidental commits (git/IDE no longer recognizes it as an active repo); restoring via DevZen renames it back automatically.',
  archiveDescRemote: 'Remote:',
  archiveDirtyTitle: 'Unsynced changes detected',
  archiveDirtyHint: 'Strongly recommend commit + push first. If you know the risk, force archive (untracked files kept, tracked changes lost).',
  archiveConfirm: 'Archive',
  archiveForceConfirm: 'I understand, force archive',
  archiving: 'Archiving…',
  archiveSuccess: 'Archived, freed {size}',
  archiveFailed: 'Archive failed: {err}',
  archiveChecking: 'Checking project state…',
  homeArchivedTitle: 'Archived Projects',
  homeArchivedTagline: 'Source code and build artifacts are removed; .git is kept (renamed to .git.devzen-archived to prevent accidental commits). Click Restore to bring tracked files back offline.',
  homeArchivedEmpty: 'No archived projects yet.',
  homeArchivedRestore: 'Restore',
  homeArchivedForget: 'Forget',
  homeArchivedForgetTitle: 'Remove from list only, files untouched',
  homeArchivedMissing: 'Path no longer exists',
  archivedMissingHint: '⚠ Project folder is missing',
  archivedColdHint: '❄ Cold-stored · restorable from bundle',
  archivedRemoveRecord: 'Remove record',
  archivedRemoveRecordTitle: 'Remove this record from the list (local files and bundles are untouched)',
  homeArchivedFreed: 'Freed',
  homeArchivedAt: 'Archived',
  homeArchivedEntryTitle: 'Archived projects · {count}',
  homeArchivedEntryHint: 'View all',
  archivesCount: 'Archived',
  archivesTotalFreed: 'Total freed',
  archivesSearch: 'Search archived projects by name or path…',
  archivesSortBy: 'Sort',
  archivesSortArchivedAt: 'Archived time',
  archivesSortFreed: 'Freed size',
  archivesSortName: 'Name',
  archivesSortDesc: 'Switch to ascending',
  archivesSortAsc: 'Switch to descending',
  archivesNoMatch: 'No archived projects match.',
  restoreSuccess: 'Restored',
  restoreFailed: 'Restore failed: {err}',
  restoreHintsTitle: 'Suggested next steps:',
  restoreHintsRevealHint: 'Click "Reveal" to open the project folder in Finder.',
  restoring: 'Restoring…',
  restoreCancel: 'Close',
  forgetConfirm: 'Remove this archive from the list? Local files will not be touched.',

  // --- Bundle (cold backup) ---
  bundleSettingsTitle: 'Backup Directory',
  bundleSettingsDesc: 'Archived projects can be compressed into a single .tar.gz cold-backup file. They will all be stored under this directory.',
  bundleSettingsNotSet: 'Not configured',
  bundleSettingsPick: 'Choose directory…',
  bundleSettingsChange: 'Change…',
  bundleSettingsReveal: 'Reveal in file manager',
  bundleSettingsWarn: 'Bundles include .env and source code. Do NOT upload to public clouds.',
  bundleSettingsDefaultHint: 'Suggested: ',
  bundleSettingsMigrateConfirm:
    'Switch the backup directory and move existing bundles?\n\n{count} bundle(s) ({size}) are not inside the new directory.\n\n· OK: copy to the new directory → verify sha256 → delete the old files (slower across disks)\n· Cancel: only switch the directory. Old bundles stay where they are and remain fully usable.',
  bundleSettingsMigrateBtn: 'Move {count} old bundle(s) into this directory',
  bundleSettingsMigrateDone:
    'Migration finished: {moved} moved, {repointed} re-linked, {skipped} skipped (file missing).',
  bundleSettingsMigrateFailedItem: '· {name}: {err}',
  bundleSettingsMigrateFailed: 'Migration failed: {err}',
  bundleBtn: 'Bundle',
  bundleBtnTitle: 'Compress this archived project into a .tar.gz cold backup for one-click restore later',
  bundleBtnDisabledNoBackupDir: 'Set the backup directory in Preferences first',
  bundleBtnDisabledMissing: 'Original path no longer exists',
  bundleAndRemoveBtn: 'Bundle & remove dir',
  bundleAndRemoveTitle: 'Create bundle → verify sha256 → delete original directory. Original is touched ONLY after both checks pass.',
  bundleAndRemoveConfirm:
    'Bundle this project and DELETE the original directory?\n\n· A cold backup will be created and sha256-verified\n· Only after verification, the original directory is permanently deleted\n\nThis cannot be undone. You can restore later from the bundle to the original path or a new location.',
  bundleAndRemoveOk: 'Bundled and original directory removed',
  bundleAndRemoveFailed: 'Failed: {err}',
  bundleProgressTitle: 'Bundling…',
  bundleProgressRestoreTitle: 'Restoring from bundle…',
  bundleProgressMigrateTitle: 'Moving bundles…',
  bundleProgressBytes: '{processed} / {total}',
  bundleProgressEntry: 'Current: {path}',
  bundleSuccess: 'Bundle created',
  bundleFailed: 'Bundle failed: {err}',
  bundleListEmpty: 'No bundles yet for this project',
  bundleListToggleShow: 'Bundles · {count}',
  bundleListToggleHide: 'Hide bundles',
  bundleDialogTitle: '{name} · Bundles',
  bundleItemSize: 'Size',
  bundleItemBundledAt: 'Bundled',
  bundleItemSha256: 'sha256',
  bundleItemRestore: 'Restore…',
  bundleItemReveal: 'Reveal',
  bundleItemDelete: 'Delete bundle',
  bundleItemMissing: 'Bundle file missing',
  bundleItemVerify: 'Verify integrity',
  bundleVerifyOk: 'sha256 verified, bundle is intact',
  bundleVerifyFail: 'sha256 verify failed: {err}',
  bundleDeleteConfirm: 'Delete bundle "{name}"? This cannot be undone.',
  bundleOrphanTitle: 'Orphan bundles (original archive forgotten)',
  bundleOrphanEmpty: '',
  restoreBundleDialogTitle: 'Restore from bundle',
  restoreBundleSourceLabel: 'Bundle',
  restoreBundleOriginalLabel: 'Original path',
  restoreBundleTargetLabel: 'Restore to',
  restoreBundleUseOriginal: 'Use original path',
  restoreBundlePickOther: 'Choose other location…',
  restoreBundleHint: 'Target must be empty or non-existent.',
  restoreBundleConfirm: 'Restore',
  restoreBundleSuccess: 'Restored',
  restoreBundleFailed: 'Restore failed: {err}',
  restoreBundleVerifying: 'Verifying sha256…',

  // --- Cold storage (relocation) ---
  coldTitle: 'Cold Storage',
  coldTagline: 'Move rarely used directories to the external disk and restore them in place when needed.',
  coldRelocateBtn: 'Relocate a directory…',
  coldRefresh: 'Refresh',
  coldStorageDirLabel: 'Cold storage dir',
  coldNotSetTitle: 'Cold storage directory not set',
  coldNotSetDesc: 'Choose a directory on the external disk before relocating.',
  coldGoSettings: 'Open settings',
  coldSettingsChange: 'Change directory…',
  coldOnline: 'Connected',
  coldOffline: 'External disk not connected or directory unreachable',
  coldFree: 'Free',
  coldInternalWarn: 'Note: cold storage is currently on the internal disk; relocating will not free main disk space.',
  coldCount: 'Items',
  coldTotalSize: 'Total size',
  coldPresetsTitle: 'Common dev directories',
  coldPresetsEmpty: 'No common dev directories detected.',
  coldPresetCustom: 'Choose another directory…',
  coldPresetCustomDesc: 'Pick any directory not listed above',
  coldPresetRelocated: 'Relocated',
  coldRecordsTitle: 'Cold storage items',
  coldEmpty: 'Nothing in cold storage yet. Click "Relocate a directory…" to start.',
  coldStatusAvailable: 'In cold storage',
  coldStatusOffline: 'Disk offline',
  coldStatusRestored: 'Restored',
  coldStatusLost: 'Copy missing',
  coldStatusLinked: 'Externalized',
  coldStatusLinkMissing: 'Symlink missing',
  coldLinkedTitle: 'The app lives on the external disk and the original location is a symlink; it opens normally while the disk is connected.',
  coldLinkMissingTitle: 'No symlink at the original location points to the cold copy, so the app cannot open; use "Restore" to move it back.',
  coldRelocatedAt: 'Relocated',
  coldRestoredAt: 'Restored',
  coldBusy: 'Working…',
  coldOriginalExists: 'Original dir not fully removed',
  coldOriginalExistsTitle: 'The cold copy is verified, but the original directory could not be removed completely',
  coldRetryRemove: 'Retry removing original',
  coldRetryRemoveConfirm: 'Try removing the original directory again? This only runs while the cold copy exists.',
  coldRetryRemoveOk: 'Original directory removed',
  coldRetryRemoveFailed: 'Failed to remove original directory: {err}',
  coldVerify: 'Verify copy',
  coldVerifyOk: 'Copy verified, intact',
  coldVerifyFail: 'Copy verification failed: {err}',
  coldDeleteCopy: 'Delete copy',
  coldDeleteCopyConfirm: 'Delete cold copy "{name}"? This cannot be undone.',
  coldDeleteCopyLinkNote: 'The symlink at the original location will be removed too, so the app will no longer open.',
  coldDeleteCopyForceConfirm:
    'The original directory no longer exists; this copy is the only remaining data.\n\nPermanently delete "{name}"?',
  coldDeleteCopyFailed: 'Delete failed: {err}',
  coldForget: 'Forget',
  coldForgetConfirm: 'Remove this record only; no files are touched.',
  coldRestoreAgain: 'Restore again…',
  relocateDialogTitle: 'Relocate to cold storage',
  relocateSourceLabel: 'Source directory',
  relocatePickDir: 'Choose…',
  relocateReveal: 'Show in Finder',
  relocationImpactTitle: 'What happens after moving',
  relocationImpactCache: 'Cache only',
  relocationImpactUnavailable: 'Unavailable until restored',
  relocationImpactData: 'Holds irreplaceable data',
  relocationImpactLinked: 'Usable while disk connected',
  relocationImpactQuitNote: 'Quit any app that uses this directory first (IDEs, build processes, package managers).',
  relocationImpactAppSubject: 'This is an application ({app}).',
  relocationImpactAppDirSubject: 'This is an application directory.',
  relocationImpactAppCold: 'Once moved it cannot launch: Launchpad and Spotlight will not find it, and launchers such as Cocos Dashboard or Unity Hub will report the version as missing. Restore it from cold storage when needed — same path, no reinstall.',
  relocationImpactAppLink: 'The whole directory moves to the external disk with a symlink left in place, so the app opens from its original path; while the disk is disconnected it will not open (no data loss) and comes back once reconnected.',
  relocateModeLabel: 'Storage mode',
  relocateModeTar: 'tar archive (recommended)',
  relocateModeTarDesc: 'Preserves permissions, xattrs, symlinks and hard links; verified item by item on restore.',
  relocateModeRaw: 'Raw copy (no archive)',
  relocateModeRawDesc: 'Copies the directory as-is so it stays browsable; exFAT disks lose symlinks and some metadata.',
  relocateModeLink: 'External, keep a symlink',
  relocateModeLinkDesc: 'Moves the whole directory to the external disk and leaves a symlink in place: the app opens normally while the disk is connected and fails to open when it is not (no data loss). App directories under /Applications or ~/Applications only.',
  relocateNoColdDir: 'Cold storage directory is not set.',
  relocateChecking: 'Checking source directory and cold storage…',
  relocateSizeLabel: 'Size',
  relocateEntriesLabel: 'Entries',
  relocateColdVolumeLabel: 'Cold volume',
  relocateInsufficientSpace: 'Not enough space in cold storage: about {size} needed, {free} free.',
  relocateWarningsTitle: 'Please note',
  relocateIrreplaceableWarn: 'This directory holds content that cannot be rebuilt if lost. Make sure cold storage is reliable or keep another backup.',
  relocateAck: 'I understand the risks above',
  relocateFlowNote: 'Flow: scan source → write cold copy → verify → remove original. If any step fails, the original is left untouched.',
  relocateFlowNoteLink: 'Flow: scan source → write cold copy → verify → remove original → create symlink in place. If any step fails, the original is left untouched.',
  relocateConfirm: 'Relocate',
  relocateRunning: 'Relocating…',
  relocateDoneWarning: 'The cold copy is in place, but removing the original failed: {err}\nUse "Retry removing original" in the cold storage list.',
  relocateDoneLinkWarning: 'The cold copy is in place, but the symlink could not be created: {err}\nThe app cannot open for now; use "Restore" in the cold storage list to move it back.',
  restoreRelocationTitle: 'Restore from cold storage',
  restoreRelocationCopyLabel: 'Cold copy',
  restoreRelocationKeepCopy: 'Keep the cold copy after restore (deleted by default once verified)',
  restoreRelocationConfirm: 'Restore',
  restoreRelocationRunning: 'Restoring…',
  restoreRelocationSuccess: 'Restored to: {path}\nCold copy and record removed.',
  restoreRelocationSuccessKept: 'Restored to: {path}\nCold copy kept.',
  restoreRelocationFailed: 'Restore failed: {err}',
  restoreRelocationLinkNote: 'After the restore, the symlink at the original location is replaced by the real directory and the app returns to the internal disk.',
  relocationProgressTitle: 'Relocating to cold storage…',
  relocationProgressRestoreTitle: 'Restoring from cold storage…',
  relocationPhaseScan: 'Scanning source directory…',
  relocationPhaseTransfer: 'Writing to cold storage…',
  relocationPhaseVerify: 'Verifying…',
  relocationPhaseRestore: 'Copying to target directory…',
  relocationPhaseRemoveSource: 'Removing original directory…',
  relocationPhaseRemoveCopy: 'Removing cold copy…',
  coldSettingsTitle: 'Cold storage directory (external disk)',
  coldSettingsDesc: '"Relocate to cold storage" moves rarely used directories into this directory on the external disk; restore them in place later.',
  coldSettingsRemapped: 'Re-pointed {count} relocation record(s) to the new directory.',
  homeColdEntryTitle: 'Cold storage · {count}',
  homeColdEntryNone: 'Cold storage',
  homeColdEntryHint: 'View cold storage items or relocate a directory'
};

const messages: Record<Lang, Record<string, string>> = { zh, en };

export type Messages = Record<string, string>;
export type MessageKey = keyof typeof zh;

export function getMessages(lang: Lang): Messages {
  return messages[lang] ?? messages.zh;
}

// ---------------- 常见开发目录：展示名、搬走后的影响 ----------------

/**
 * 预设的展示名，以预设 id 为键，缺任何一条 TS 就会报错（和下面的影响说明一样）。
 * 名称跟着界面语言走；语言偏好只存在渲染层（localStorage），主进程不知道当前语言，
 * 所以名称放在这里按语言取，不写进主进程的预设定义随数据下发。
 */
const PRESET_LABEL_ZH: Record<RelocationPresetId, string> = {
  // ---- 移动开发 ----
  'android-sdk': 'Android SDK',
  'android-avd': 'Android 模拟器镜像',
  'android-studio-cache': 'Android Studio 缓存',
  'gradle-caches': 'Gradle 缓存',
  'gradle-wrapper': 'Gradle Wrapper 发行版',

  // ---- Apple 生态 ----
  'xcode-derived-data': 'Xcode DerivedData',
  'xcode-device-support': 'Xcode 设备支持文件',
  'xcode-archives': 'Xcode 归档',
  'simulator-caches': '模拟器缓存',
  'cocoapods-specs': 'CocoaPods Specs 仓库',
  'cocoapods-cache': 'CocoaPods 缓存',
  'unity-cache': 'Unity 包缓存（2022 及更早）',
  'unity-upm-cache': 'Unity 包缓存（Unity 6+）',
  'godot-templates': 'Godot 导出模板',

  // ---- 前端 ----
  'npm-cache': 'npm 缓存',
  'pnpm-store': 'pnpm store',
  'pnpm-cache': 'pnpm 缓存',
  'yarn-cache': 'Yarn 缓存',
  'bun-cache': 'bun 缓存',
  'electron-cache': 'Electron 下载缓存',
  'electron-builder-cache': 'electron-builder 缓存',
  'playwright': 'Playwright 浏览器',
  'puppeteer': 'Puppeteer 浏览器',

  // ---- 后端 ----
  'maven': 'Maven 本地仓库',
  'cargo-registry': 'Cargo 注册表缓存',
  'cargo-git': 'Cargo git 依赖',
  'rustup-toolchains': 'Rust 工具链',
  'go-mod': 'Go 模块缓存',
  'go-build': 'Go 构建缓存',
  'nuget': 'NuGet 包缓存',
  'homebrew-cache': 'Homebrew 下载缓存',
  'konan': 'Kotlin/Native 工具链',

  // ---- Python 环境 ----
  'pip-cache': 'pip 缓存',
  'uv-cache': 'uv 缓存',
  'pyenv-versions': 'pyenv Python 版本',
  'miniconda-envs': 'Miniconda 环境',
  'anaconda-envs': 'Anaconda 环境',
  'virtualenvs': 'virtualenvwrapper 环境',

  // ---- AI / 模型 ----
  'ollama-models': 'Ollama 模型',
  'huggingface': 'Hugging Face 模型缓存',
  'torch': 'PyTorch 模型缓存',

  // ---- 工具 ----
  'jetbrains-cache': 'JetBrains IDE 缓存'
};

const PRESET_LABEL_EN: Record<RelocationPresetId, string> = {
  // ---- 移动开发 ----
  'android-sdk': 'Android SDK',
  'android-avd': 'Android emulators (AVD)',
  'android-studio-cache': 'Android Studio caches',
  'gradle-caches': 'Gradle cache',
  'gradle-wrapper': 'Gradle Wrapper distributions',

  // ---- Apple 生态 ----
  'xcode-derived-data': 'Xcode DerivedData',
  'xcode-device-support': 'Xcode device support files',
  'xcode-archives': 'Xcode archives',
  'simulator-caches': 'Simulator caches',
  'cocoapods-specs': 'CocoaPods Specs repo',
  'cocoapods-cache': 'CocoaPods cache',
  'unity-cache': 'Unity package cache (2022 and earlier)',
  'unity-upm-cache': 'Unity package cache (Unity 6+)',
  'godot-templates': 'Godot export templates',

  // ---- 前端 ----
  'npm-cache': 'npm cache',
  'pnpm-store': 'pnpm store',
  'pnpm-cache': 'pnpm cache',
  'yarn-cache': 'Yarn cache',
  'bun-cache': 'bun cache',
  'electron-cache': 'Electron download cache',
  'electron-builder-cache': 'electron-builder cache',
  'playwright': 'Playwright browsers',
  'puppeteer': 'Puppeteer browsers',

  // ---- 后端 ----
  'maven': 'Maven local repository',
  'cargo-registry': 'Cargo registry cache',
  'cargo-git': 'Cargo git dependencies',
  'rustup-toolchains': 'Rust toolchains',
  'go-mod': 'Go module cache',
  'go-build': 'Go build cache',
  'nuget': 'NuGet package cache',
  'homebrew-cache': 'Homebrew download cache',
  'konan': 'Kotlin/Native toolchain',

  // ---- Python 环境 ----
  'pip-cache': 'pip cache',
  'uv-cache': 'uv cache',
  'pyenv-versions': 'pyenv Python versions',
  'miniconda-envs': 'Miniconda environments',
  'anaconda-envs': 'Anaconda environments',
  'virtualenvs': 'virtualenvwrapper environments',

  // ---- AI / 模型 ----
  'ollama-models': 'Ollama models',
  'huggingface': 'Hugging Face model cache',
  'torch': 'PyTorch model cache',

  // ---- 工具 ----
  'jetbrains-cache': 'JetBrains IDE caches'
};

const PRESET_LABEL: Record<Lang, Record<RelocationPresetId, string>> = {
  zh: PRESET_LABEL_ZH,
  en: PRESET_LABEL_EN
};

/** 预设目录的展示名 */
export function getPresetLabel(id: RelocationPresetId, lang: Lang): string {
  return PRESET_LABEL[lang][id];
}

/** 影响等级：cache = 只是缓存，下次用到自动重建；unavailable = 恢复前相关功能不可用；data = 含不会自动重建的数据 */
export type RelocationImpactLevel = 'cache' | 'unavailable' | 'data' | 'linked';

export interface RelocationImpact {
  level: RelocationImpactLevel;
  /** 搬走后的影响说明 */
  text: string;
}

/** 各等级标签对应的文案键 */
export const IMPACT_LEVEL_KEY: Record<RelocationImpactLevel, string> = {
  cache: 'relocationImpactCache',
  unavailable: 'relocationImpactUnavailable',
  data: 'relocationImpactData',
  linked: 'relocationImpactLinked'
};

/**
 * 以预设 id 为键，缺任何一条 TS 都会报错。不做成普通文案键是因为 Messages 为 Record<string, string>，
 * 那样漏译只会在运行时显示 undefined。每条说明写的都是核实过的工具行为（官方文档或目录实际结构），改动时先核实再写。
 */
const PRESET_IMPACT_ZH: Record<RelocationPresetId, RelocationImpact> = {
  // ---- 移动开发 ----
  'android-sdk': {
    level: 'unavailable',
    text: 'Android Studio 和 Gradle 找不到 SDK，Android 项目在恢复前无法编译、运行，SDK 自带的 adb、emulator 等命令也用不了。恢复后路径不变，直接可用；也可以在 Android Studio 的 SDK Manager 里重新下载（数 GB，需联网）。'
  },
  'android-avd': {
    level: 'data',
    text: '这些模拟器会从设备列表里消失、无法启动。模拟器里安装的应用、登录的账号和数据，任何工具都不会自动重建，恢复之后才会回来。'
  },
  'android-studio-cache': {
    level: 'data',
    text: 'Android Studio 的索引和缓存，其中也包含 Local History（本地修改历史）。下次打开项目时会重新建立索引（较慢）；恢复前无法用 Local History 找回未提交的历史版本。IDE 的设置、插件和项目本身不受影响。'
  },
  'gradle-caches': {
    level: 'cache',
    text: 'Gradle 下载的依赖和各种转换缓存。已构建过的项目不受影响；下次构建时会自动重新下载、重新生成，需要联网，首次会明显变慢。'
  },
  'gradle-wrapper': {
    level: 'cache',
    text: '各版本 Gradle 的发行包。下次运行 ./gradlew 时会自动重新下载对应版本（每个版本一两百 MB，需联网）。'
  },

  // ---- Apple 生态 ----
  'xcode-derived-data': {
    level: 'cache',
    text: 'Xcode 的编译中间产物和索引。下次编译时自动重建，包括重新拉取 Swift Package 依赖；首次是全量编译，会慢很多。'
  },
  'xcode-device-support': {
    level: 'cache',
    text: '连接真机调试用的符号文件。下次连接对应设备时 Xcode 会重新生成（要等几分钟），无需恢复。'
  },
  'xcode-archives': {
    level: 'data',
    text: 'Xcode Organizer 里的归档。恢复前无法用它们上传 App Store / TestFlight，也无法还原这些版本的崩溃符号；归档本身无法重新生成。'
  },
  'simulator-caches': {
    level: 'cache',
    text: '模拟器的系统符号缓存。下次启动模拟器时自动重建，首次启动会慢一些。模拟器设备和其中的数据不在这个目录，不受影响。'
  },
  'cocoapods-specs': {
    level: 'cache',
    text: 'CocoaPods 的 Specs 索引。下次 pod install 时会自动重新建立，需要联网，可能要几分钟。'
  },
  'cocoapods-cache': {
    level: 'cache',
    text: 'CocoaPods 下载过的 pod 源码包。下次 pod install / pod update 需要时重新联网下载；项目里已经安装好的 Pods 不受影响。'
  },
  'unity-cache': {
    level: 'cache',
    text: 'Unity 2022 及更早版本的 Package Manager 全局缓存：注册表元数据、下载并解压的包，以及旧版编辑器从资源商店下载的包。下次打开项目时 Unity 会按清单重新下载需要的包（需联网）；项目本身不受影响。资源商店里已下架的包无法重新下载。'
  },
  'unity-upm-cache': {
    level: 'cache',
    text: 'Unity 6 及更新版本的 Package Manager 全局缓存：从注册表取到的包内容和元数据，以及通过 Git LFS 下载的文件。下次打开项目时 Unity 会自动重新下载（需联网），首次会慢一些；项目本身不受影响。'
  },
  'godot-templates': {
    level: 'unavailable',
    text: 'Godot 的导出模板。恢复前 Godot 无法导出 Android / iOS / 桌面安装包，编辑器和项目本身不受影响；也可以在 Godot 的「管理导出模板」里重新下载（需联网）。'
  },

  // ---- 前端 ----
  'npm-cache': {
    level: 'cache',
    text: 'npm 下载过的包。已安装的 node_modules 不受影响；下次 npm install 需要的包会重新联网下载，缓存目录会自动重建。等同于 npm cache clean --force。'
  },
  'pnpm-store': {
    level: 'cache',
    text: 'pnpm 的全局包仓库。已安装的 node_modules 不受影响（里面的文件不会跟着消失）；下次 pnpm install 时重新下载并重建，需要联网。'
  },
  'pnpm-cache': {
    level: 'cache',
    text: 'pnpm 的注册表元数据缓存。下次安装时自动重新获取，只是首次查询稍慢。'
  },
  'yarn-cache': {
    level: 'cache',
    text: 'Yarn Classic 下载过的包。下次 yarn install 需要时重新联网下载；项目里已安装的依赖不受影响。Yarn 2+ 的缓存在各项目的 .yarn 目录里，不在这里。'
  },
  'bun-cache': {
    level: 'cache',
    text: 'bun 下载过的包。已安装到项目里的依赖不受影响（bunfig.toml 里开启了 globalStore 的项目除外，它们的依赖是指向这里的链接）；下次 bun install 重新联网下载。等同于 bun pm cache rm。'
  },
  'electron-cache': {
    level: 'cache',
    text: '安装 electron npm 包时下载的 Electron 压缩包。各项目 node_modules 里已经装好的 Electron 不受影响；下次安装或打包需要时重新联网下载（每个版本约 100 MB）。'
  },
  'electron-builder-cache': {
    level: 'cache',
    text: 'electron-builder 打包时用到的 Electron 发行包和打包工具。下次打包时自动重新下载，需要联网。'
  },
  'playwright': {
    level: 'unavailable',
    text: 'Playwright 下载的 Chromium / Firefox / WebKit。恢复前测试会因找不到浏览器而失败；需要执行 npx playwright install 重新下载（数百 MB，需联网），或把目录恢复回来。'
  },
  'puppeteer': {
    level: 'unavailable',
    text: 'Puppeteer 下载的 Chrome。恢复前启动浏览器会失败；需要执行 npx puppeteer browsers install 重新下载（需联网），或把目录恢复回来。'
  },

  // ---- 后端 ----
  'maven': {
    level: 'cache',
    text: 'Maven / Gradle 下载的 Java 依赖。下次构建时自动重新下载，需要联网。注意：用 mvn install 安装到本地仓库的自建构件不会从网上下载，需要重新构建安装。settings.xml（镜像、私服账号）不在这里，不受影响。'
  },
  'cargo-registry': {
    level: 'cache',
    text: 'crates.io 下载的 crate 源码和索引。下次 cargo build 时自动重新下载，需要联网；已编译的 target 目录不受影响。'
  },
  'cargo-git': {
    level: 'cache',
    text: '以 git 方式依赖的 crate 的克隆。下次 cargo build 时自动重新克隆，需要联网并能访问对应仓库。'
  },
  'rustup-toolchains': {
    level: 'unavailable',
    text: '用 rustup 安装的 Rust 工具链（rustc、cargo、标准库）。恢复前 cargo / rustc 会报 toolchain 未安装，Rust 项目无法编译。也可以用 rustup toolchain install 重新下载（每套几百 MB，需联网）；项目用 rust-toolchain.toml 指定版本时，rustup 会在首次调用时自动重装。'
  },
  'go-mod': {
    level: 'cache',
    text: '下载过的 Go 模块源码。下次 go build / go mod download 时自动重新下载，需要联网；带 vendor 目录的项目不受影响。等同于 go clean -modcache。'
  },
  'go-build': {
    level: 'cache',
    text: 'Go 的编译缓存。下次编译时自动重建，首次会变慢。等同于 go clean -cache。'
  },
  'nuget': {
    level: 'cache',
    text: '下载过的 .NET NuGet 包。下次还原（dotnet restore / 构建）时自动重新下载，需要联网；来自本地私有源的包需要该源仍然可用。'
  },
  'homebrew-cache': {
    level: 'cache',
    text: 'brew 下载过的安装包。已安装的软件不受影响；下次 brew install / upgrade 需要时重新联网下载。'
  },
  'konan': {
    level: 'cache',
    text: 'Kotlin/Native 编译器及依赖。下次构建 Kotlin/Native 目标时，Gradle 插件会自动重新下载（几百 MB，需联网）。'
  },

  // ---- Python 环境 ----
  'pip-cache': {
    level: 'cache',
    text: 'pip 下载过的包，只用来加速重复安装。已安装的 Python 包和虚拟环境都不受影响；下次 pip install 需要的包会重新联网下载，首次会慢一些，缓存目录会自动重建。等同于 pip cache purge。'
  },
  'uv-cache': {
    level: 'cache',
    text: 'uv 下载过的包和构建产物。已创建的虚拟环境不受影响；下次 uv sync / uv pip install 时自动重新下载和构建，需要联网。等同于 uv cache clean。'
  },
  'pyenv-versions': {
    level: 'unavailable',
    text: '用 pyenv 安装的 Python 解释器。恢复前这些版本用不了：指定了版本的项目会报 version not installed，基于它们创建的虚拟环境里的 python 链接会失效。可以用 pyenv install <版本> 重新安装，但那些虚拟环境需要删掉重建。'
  },
  'miniconda-envs': {
    level: 'data',
    text: 'conda 环境。恢复前无法激活或使用这些环境（base 环境不受影响），指向它们的 Jupyter kernel 等也会失效。工具不会自动重建：除非手头有 environment.yml 或导出的包列表，否则环境里装了什么只有恢复后才能找回。'
  },
  'anaconda-envs': {
    level: 'data',
    text: 'conda 环境。恢复前无法激活或使用这些环境（base 环境不受影响），指向它们的 Jupyter kernel 等也会失效。工具不会自动重建：除非手头有 environment.yml 或导出的包列表，否则环境里装了什么只有恢复后才能找回。'
  },
  'virtualenvs': {
    level: 'data',
    text: 'virtualenvwrapper 创建的虚拟环境。恢复前无法用 workon 进入或使用这些环境。工具不会自动重建：除非手头有 requirements.txt 之类的导出，否则需要恢复才能找回。'
  },

  // ---- AI / 模型 ----
  'ollama-models': {
    level: 'data',
    text: '已下载或自己创建的本地模型。恢复前 ollama list 为空，无法运行这些模型。从官方仓库下载的模型可以用 ollama pull 重新拉取（每个几 GB）；自己导入权重创建的模型无法重新拉取，只能恢复。'
  },
  'huggingface': {
    level: 'cache',
    text: '从 Hugging Face Hub 下载的模型和快照。下次加载对应模型时自动重新下载（可能几 GB，需要联网和访问权限）。'
  },
  'torch': {
    level: 'cache',
    text: 'torch.hub / torchvision 下载的预训练模型权重。下次加载时自动重新下载，需要联网。'
  },

  // ---- 工具 ----
  'jetbrains-cache': {
    level: 'data',
    text: '所有 JetBrains IDE 的索引和缓存，其中也包含 Local History（本地修改历史）。下次打开项目时会重新建立索引（较慢）；恢复前无法用 Local History 找回未提交的历史版本。IDE 的设置、插件和项目本身不受影响。'
  }
};

const PRESET_IMPACT_EN: Record<RelocationPresetId, RelocationImpact> = {
  // ---- 移动开发 ----
  'android-sdk': {
    level: 'unavailable',
    text: 'Android Studio and Gradle can no longer find the SDK. Until it is restored, Android projects will not build or run, and SDK tools such as adb and emulator stop working. Restoring brings everything back at the same path. Alternatively, re-download it from the SDK Manager in Android Studio (several GB, network required).'
  },
  'android-avd': {
    level: 'data',
    text: 'These emulators disappear from the device list and cannot be started. The apps, signed-in accounts and data inside them are not rebuilt by any tool; they come back only after a restore.'
  },
  'android-studio-cache': {
    level: 'data',
    text: 'Indexes and caches of Android Studio, which also include Local History. Projects are re-indexed the next time they open (slower), and until the directory is restored Local History cannot recover uncommitted revisions. IDE settings, plugins and the projects themselves are not affected.'
  },
  'gradle-caches': {
    level: 'cache',
    text: 'Dependencies and transform caches downloaded by Gradle. Projects that have been built are not affected; the next build downloads and regenerates them automatically, which needs a network connection and is noticeably slower the first time.'
  },
  'gradle-wrapper': {
    level: 'cache',
    text: 'Downloaded Gradle distributions. The next ./gradlew run downloads the matching version again (roughly 100-200 MB per version, network required).'
  },

  // ---- Apple 生态 ----
  'xcode-derived-data': {
    level: 'cache',
    text: 'Xcode build products and indexes. Rebuilt automatically on the next build, including re-fetching Swift Package dependencies; the first build is a full build and takes much longer.'
  },
  'xcode-device-support': {
    level: 'cache',
    text: 'Debug symbols for physical iOS devices. Xcode regenerates them the next time the matching device is connected (allow a few minutes); no restore needed.'
  },
  'xcode-archives': {
    level: 'data',
    text: 'The archives shown in Xcode Organizer. Until restored, they cannot be uploaded to the App Store / TestFlight and crash reports from those builds cannot be symbolicated; archives cannot be regenerated.'
  },
  'simulator-caches': {
    level: 'cache',
    text: 'System symbol caches for the simulators. Rebuilt automatically the next time a simulator starts, which makes the first launch slower. Simulator devices and their data live elsewhere and are not affected.'
  },
  'cocoapods-specs': {
    level: 'cache',
    text: 'The CocoaPods Specs index. It is set up again automatically on the next pod install; this needs a network connection and can take a few minutes.'
  },
  'cocoapods-cache': {
    level: 'cache',
    text: 'Pod source packages downloaded by CocoaPods. Re-downloaded on the next pod install / pod update when needed; the Pods already installed in projects are not affected.'
  },
  'unity-cache': {
    level: 'cache',
    text: 'The Package Manager global cache of Unity 2022 and earlier: registry metadata, downloaded and extracted packages, and Asset Store packages fetched by older editors. Unity re-downloads the packages a project needs the next time it opens (network required); the project itself is not affected. Asset Store packages that have been removed from the store cannot be downloaded again.'
  },
  'unity-upm-cache': {
    level: 'cache',
    text: 'The Package Manager global cache of Unity 6 and later: package contents and metadata fetched from registries, plus files downloaded through Git LFS. Unity downloads them again automatically the next time a project opens (network required), which makes the first open slower; the project itself is not affected.'
  },
  'godot-templates': {
    level: 'unavailable',
    text: 'Godot export templates. Until restored, Godot cannot export Android / iOS / desktop builds; the editor and the projects themselves are not affected. They can also be re-downloaded from Manage Export Templates (network required).'
  },

  // ---- 前端 ----
  'npm-cache': {
    level: 'cache',
    text: 'Packages downloaded by npm. Installed node_modules are not affected; the next npm install downloads what it needs again and the cache directory is rebuilt automatically. Same effect as npm cache clean --force.'
  },
  'pnpm-store': {
    level: 'cache',
    text: 'The global package store of pnpm. Installed node_modules keep working (their files do not disappear with the store); the next pnpm install downloads and rebuilds the store, network required.'
  },
  'pnpm-cache': {
    level: 'cache',
    text: 'Registry metadata cached by pnpm. Fetched again automatically on the next install; only the first lookup is slower.'
  },
  'yarn-cache': {
    level: 'cache',
    text: 'Packages downloaded by Yarn Classic. Re-downloaded on the next yarn install when needed; dependencies already installed in projects are not affected. Yarn 2+ keeps its cache in the .yarn directory of each project, not here.'
  },
  'bun-cache': {
    level: 'cache',
    text: 'Packages downloaded by bun. Dependencies already installed in projects keep working (except projects that enable globalStore in bunfig.toml, where they are links into this directory); the next bun install downloads them again. Same effect as bun pm cache rm.'
  },
  'electron-cache': {
    level: 'cache',
    text: 'Electron archives downloaded when installing the electron npm package. Electron already installed in the node_modules of a project is not affected; the next install or packaging run downloads it again when needed (about 100 MB per version).'
  },
  'electron-builder-cache': {
    level: 'cache',
    text: 'Electron distributions and packaging tools used by electron-builder. Downloaded again automatically on the next build; network required.'
  },
  'playwright': {
    level: 'unavailable',
    text: 'Chromium / Firefox / WebKit downloaded by Playwright. Until restored, tests fail because the browsers are missing; run npx playwright install to download them again (several hundred MB, network required), or restore the directory.'
  },
  'puppeteer': {
    level: 'unavailable',
    text: 'Chrome downloaded by Puppeteer. Until restored, launching the browser fails; run npx puppeteer browsers install to download it again (network required), or restore the directory.'
  },

  // ---- 后端 ----
  'maven': {
    level: 'cache',
    text: 'Java dependencies downloaded by Maven / Gradle. Downloaded again automatically on the next build; network required. Note: artifacts you installed yourself with mvn install are not fetched from any remote and must be built and installed again. settings.xml (mirrors, credentials) is not stored here and is not affected.'
  },
  'cargo-registry': {
    level: 'cache',
    text: 'Crate sources and the index downloaded from crates.io. Downloaded again automatically on the next cargo build; network required. Existing target directories are not affected.'
  },
  'cargo-git': {
    level: 'cache',
    text: 'Checkouts of git dependencies. Cloned again automatically on the next cargo build; needs a network connection and access to the repositories.'
  },
  'rustup-toolchains': {
    level: 'unavailable',
    text: 'Rust toolchains installed with rustup (rustc, cargo, the standard library). Until restored, cargo / rustc report that the toolchain is not installed and Rust projects cannot build. They can be downloaded again with rustup toolchain install (a few hundred MB each, network required); when a project pins a version in rust-toolchain.toml, rustup reinstalls it on first use.'
  },
  'go-mod': {
    level: 'cache',
    text: 'Downloaded Go module sources. Downloaded again automatically on the next go build / go mod download; network required. Projects that vendor their dependencies are not affected. Same effect as go clean -modcache.'
  },
  'go-build': {
    level: 'cache',
    text: 'The Go build cache. Rebuilt automatically on the next build, which is slower the first time. Same effect as go clean -cache.'
  },
  'nuget': {
    level: 'cache',
    text: 'Downloaded .NET NuGet packages. Restored automatically on the next dotnet restore / build; network required. Packages that come from a private local source need that source to still be available.'
  },
  'homebrew-cache': {
    level: 'cache',
    text: 'Installers downloaded by Homebrew. Installed software is not affected; the next brew install / upgrade downloads what it needs again.'
  },
  'konan': {
    level: 'cache',
    text: 'The Kotlin/Native compiler and its dependencies. The Gradle plugin downloads them again automatically on the next Kotlin/Native build (a few hundred MB, network required).'
  },

  // ---- Python 环境 ----
  'pip-cache': {
    level: 'cache',
    text: 'Packages downloaded by pip, kept only to speed up repeated installs. Installed Python packages and virtual environments are not affected; the next pip install downloads what it needs again (slower the first time) and the cache directory is rebuilt automatically. Same effect as pip cache purge.'
  },
  'uv-cache': {
    level: 'cache',
    text: 'Packages and build artifacts downloaded by uv. Existing virtual environments are not affected; the next uv sync / uv pip install downloads and rebuilds what it needs, network required. Same effect as uv cache clean.'
  },
  'pyenv-versions': {
    level: 'unavailable',
    text: 'Python interpreters installed with pyenv. Until restored they cannot be used: projects pinned to such a version fail with "version not installed", and virtual environments created from them have a broken python link. They can be reinstalled with pyenv install <version>, but those virtual environments must be recreated.'
  },
  'miniconda-envs': {
    level: 'data',
    text: 'conda environments. Until restored they cannot be activated or used (the base environment is not affected), and Jupyter kernels or similar that point at them stop working. No tool rebuilds them: unless you have an environment.yml or an exported package list, what was installed in them can only be recovered by restoring.'
  },
  'anaconda-envs': {
    level: 'data',
    text: 'conda environments. Until restored they cannot be activated or used (the base environment is not affected), and Jupyter kernels or similar that point at them stop working. No tool rebuilds them: unless you have an environment.yml or an exported package list, what was installed in them can only be recovered by restoring.'
  },
  'virtualenvs': {
    level: 'data',
    text: 'Virtual environments created by virtualenvwrapper. Until restored they cannot be used with workon. No tool rebuilds them: unless you have an export such as requirements.txt, they can only be recovered by restoring.'
  },

  // ---- AI / 模型 ----
  'ollama-models': {
    level: 'data',
    text: 'Local models you have downloaded or created. Until restored, ollama list is empty and these models cannot run. Models pulled from the official library can be pulled again with ollama pull (several GB each); models you created from your own weights cannot be pulled again and can only be restored.'
  },
  'huggingface': {
    level: 'cache',
    text: 'Models and snapshots downloaded from the Hugging Face Hub. Downloaded again automatically the next time a model is loaded (possibly several GB; network and access rights required).'
  },
  'torch': {
    level: 'cache',
    text: 'Pre-trained weights downloaded by torch.hub / torchvision. Downloaded again automatically on the next load; network required.'
  },

  // ---- 工具 ----
  'jetbrains-cache': {
    level: 'data',
    text: 'Indexes and caches of all JetBrains IDEs, which also include Local History. Projects are re-indexed the next time they open (slower), and until the directory is restored Local History cannot recover uncommitted revisions. IDE settings, plugins and the projects themselves are not affected.'
  }
};

const PRESET_IMPACT: Record<Lang, Record<RelocationPresetId, RelocationImpact>> = {
  zh: PRESET_IMPACT_ZH,
  en: PRESET_IMPACT_EN
};

/** 预设目录「搬走后的影响」；不是预设目录（id 为空）时返回 null */
export function getPresetImpact(
  id: RelocationPresetId | null | undefined,
  lang: Lang
): RelocationImpact | null {
  if (!id) return null;
  return PRESET_IMPACT[lang][id];
}

/**
 * 应用安装目录（/Applications、~/Applications 下）「搬走后的影响」，按存储形态区分：
 * 进冷区 → 恢复前不可用；外置运行（link）→ 软链接指回副本，外接盘连接时可用。
 * 说明文字与预设不同，走普通文案键（appBundle 为主进程预检查到的 .app 名，为空时按目录描述）
 */
export function getAppImpact(
  mode: RelocationStorageMode,
  appBundle: string | null,
  t: Messages
): RelocationImpact {
  const subject = appBundle
    ? t.relocationImpactAppSubject.replace('{app}', appBundle)
    : t.relocationImpactAppDirSubject;
  return mode === 'link'
    ? { level: 'linked', text: subject + t.relocationImpactAppLink }
    : { level: 'unavailable', text: subject + t.relocationImpactAppCold };
}
