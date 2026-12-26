import Residence3D from './Residence3D';

export default function DemoPage({ focus, onToggleFocus, showToast, onOpenShowroom }) {
  return (
    <Residence3D
      focus={focus}
      onToggleFocus={onToggleFocus}
      showToast={showToast}
      onOpenShowroom={onOpenShowroom}
    />
  );
}
