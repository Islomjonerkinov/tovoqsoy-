import Showroom from '../components/Showroom';

export default function DemoPage({ focus, onToggleFocus, showToast, onOpenShowroom }) {
  return (
    <Showroom
      focus={focus}
      onToggleFocus={onToggleFocus}
      showToast={showToast}
      onOpenPresentation={onOpenShowroom}
    />
  );
}
