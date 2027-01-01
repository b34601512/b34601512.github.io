// 点一下就复制：带 data-copy 的按钮和链接（微信、邮箱、手机上的「复制网址，到电脑打开」）共用这一份，每页都加载。
// 微信、抖音的内置浏览器常常不给用剪贴板接口，退回老办法（选中一段隐藏文字再复制）；都不行就把内容直接写在提示里。
(() => {
  let toast;
  let timer;

  const say = (message) => {
    toast?.remove();
    clearTimeout(timer);
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;
    document.body.append(toast);
    timer = setTimeout(() => toast.remove(), 2600);
  };

  const copyOldWay = (text) => {
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return copyOldWay(text);
    }
  };

  document.addEventListener("click", async (event) => {
    const target = event.target.closest("[data-copy]");
    if (!target) return;
    event.preventDefault();
    const { copy: text, copyDone, copyFail } = target.dataset;
    const ok = await copy(text);
    // 页面自己有地方说「已复制」的（定价页：那句话贴进微信）就听这个，preventDefault 掉提示条
    const handled = !target.dispatchEvent(new CustomEvent("copied", { bubbles: true, cancelable: true, detail: { text, ok } }));
    if (!handled) say(ok ? (copyDone ?? `已复制 ${text}`) : (copyFail ?? `没复制上，请长按选中 ${text}`));
    // 复制走的是隐藏输入框时，焦点要还给刚才点的那一个
    target.focus({ preventScroll: true });
  });
})();
