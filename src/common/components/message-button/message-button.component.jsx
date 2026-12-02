import CustomButton from "@/common/components/custom-button/custom-button.component";
import useUnreadMessages from "@/common/hooks/use-unread-messages.hook";

const MessageButton = ({
  onClick,
  className = "btn-primary",
  campaignId,
  counterpartId,
  disabled = false,
}) => {
  const unreadCount = useUnreadMessages({ campaignId, counterpartId });
  const hasUnread = unreadCount > 0;
  const buttonClass = hasUnread ? className.replace(/\bbtn-primary\b/g, "btn-danger") : className;

  return (
    <CustomButton
      text="Message"
      onClick={onClick}
      disabled={disabled}
      className={hasUnread && !buttonClass.includes("btn-danger") ? `${buttonClass} btn-danger` : buttonClass}
      endIcon={
        hasUnread ? (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-xs font-medium leading-none text-red-600 [font-size:0.75rem!important]">
            {unreadCount}
          </span>
        ) : null
      }
    />
  );
};

export default MessageButton;
