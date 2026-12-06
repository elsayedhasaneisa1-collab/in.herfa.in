"use client";
export function DeleteReviewButton() {
  return (
    <button
      type="submit"
      name="status"
      value="delete"
      className="rounded-lg border border-red-700/50 bg-red-700 px-3 py-1.5 text-[11px] font-semibold text-white"
      onClick={(e) => {
        if (
          !window.confirm(
            "تحب تحذف التقييم نهائياً؟ الحذف لا يمكن التراجع عنه.",
          )
        )
          e.preventDefault();
      }}
    >
      حذف نهائي
    </button>
  );
}
