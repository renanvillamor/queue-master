import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import React, {
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";

interface BottomSheetActionProps {
  ref?: any;
  children: React.ReactNode;
}

const BottomSheetAction = React.forwardRef<any, BottomSheetActionProps>(
  ({ children, ...props }, ref) => {
    const initialRef: any = null;
    const bottomSheetRef = useRef<BottomSheetModal>(initialRef);
    const snapPoints = useMemo(() => ["50%"], []);

    const open = () => {
      bottomSheetRef.current?.present();
    };

    const close = () => {
      bottomSheetRef.current?.close();
    };

    useImperativeHandle(ref, () => ({
      open,
      close,
    }));

    const renderBackdrop = useCallback(
      (props: any) => <BottomSheetBackdrop {...props} />,
      []
    );

    return (
      <BottomSheetModal
        ref={bottomSheetRef}
        backgroundStyle={{ backgroundColor: "#0077b6" }}
        index={1}
        snapPoints={snapPoints}
        {...props}
        enablePanDownToClose={true}
        backdropComponent={renderBackdrop}
      >
        <BottomSheetView>{children}</BottomSheetView>
      </BottomSheetModal>
    );
  }
);

export default BottomSheetAction;
