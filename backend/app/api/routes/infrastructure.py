from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ...auth import get_current_user, require_admin
from ...database import get_db
from ...models import Image, LabSession, User
from ...providers import registry
from ...schemas.api import (
    HypervisorOut,
    ImageExportRequest,
    ImageImportRequest,
    ImageOperationResponse,
    ImageOut,
    NetworkConfigurationOut,
    NetworkStatusOut,
    VMOperationResponse,
    VMOut,
)
from ...services import lab_manager as lab_service
from ...services import target_manager
from ...services.image_manager import ImageError, ImageManager
from ...services.network_manager import NetworkManager
from ...services.reconciliation import reconcile_state

router = APIRouter(tags=["infrastructure"])


@router.get("/hypervisors", response_model=list[HypervisorOut])
def hypervisors(user: User = Depends(get_current_user)) -> list[HypervisorOut]:
    return [HypervisorOut(**item) for item in registry.list_hypervisors()]


@router.get("/vms", response_model=list[VMOut])
def list_vms(
    include_unmanaged: bool = Query(default=False),
    user: User = Depends(get_current_user),
) -> list[VMOut]:
    if include_unmanaged and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin role required")
    vms = target_manager.list_target_vms(include_unmanaged=include_unmanaged)
    return [VMOut(**vm) for vm in vms]


def _vm_session(db: Session, vm_id: str, user: User) -> LabSession:
    session = target_manager.find_session_for_vm(db, vm_id)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No RedRabbit session owns this target VM",
        )
    if session.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your session")
    return session


def _vm_operation_error(exc: Exception) -> HTTPException:
    from ...services.lab_manager import SessionStateError

    if isinstance(exc, SessionStateError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.post("/vms/{vm_id}/start", response_model=VMOperationResponse)
def start_vm(
    vm_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> VMOperationResponse:
    session = _vm_session(db, vm_id, user)
    try:
        session = lab_service.lab_manager.start_session(db, session)
    except Exception as exc:
        raise _vm_operation_error(exc) from exc
    return VMOperationResponse(id=session.vm_id or vm_id, state=session.status, message="Target start requested")


@router.post("/vms/{vm_id}/stop", response_model=VMOperationResponse)
def stop_vm(
    vm_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> VMOperationResponse:
    session = _vm_session(db, vm_id, user)
    try:
        session = lab_service.lab_manager.stop_session(db, session)
    except Exception as exc:
        raise _vm_operation_error(exc) from exc
    return VMOperationResponse(id=session.vm_id or vm_id, state=session.status, message="Target stopped")


@router.post("/vms/{vm_id}/reset", response_model=VMOperationResponse)
def reset_vm_endpoint(
    vm_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> VMOperationResponse:
    session = _vm_session(db, vm_id, user)
    try:
        session = lab_service.lab_manager.reset_session(db, session)
    except Exception as exc:
        raise _vm_operation_error(exc) from exc
    return VMOperationResponse(
        id=session.vm_id or vm_id,
        state=session.status,
        message="Target reset to clean snapshot",
    )


@router.get("/images", response_model=list[ImageOut])
def list_images(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[ImageOut]:
    images = ImageManager().sync_registry(db)
    return [ImageOut.model_validate(image) for image in images]


@router.post("/images/import", response_model=ImageOperationResponse)
def import_image(
    payload: ImageImportRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_admin),
) -> ImageOperationResponse:
    manager = ImageManager()
    try:
        image = manager.import_image(
            db,
            payload.source_path,
            image_id=payload.image_id,
            name=payload.name,
            wait=payload.wait,
        )
    except ImageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    return ImageOperationResponse(
        status=image.validation_status,
        message=image.validation_message,
        image=ImageOut.model_validate(image),
    )


@router.post("/images/export", response_model=ImageOperationResponse)
def export_image(
    payload: ImageExportRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_admin),
) -> ImageOperationResponse:
    manager = ImageManager()
    try:
        result = manager.export_image(
            db, payload.image_id, payload.output_format, payload.output_name
        )
    except ImageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    image = db.get(Image, payload.image_id)
    return ImageOperationResponse(
        status="exported",
        message=result["message"],
        image=ImageOut.model_validate(image) if image else None,
        output_path=result["output_path"],
        sha256=result["sha256"],
    )


@router.get("/network/status", response_model=NetworkStatusOut)
def network_status(user: User = Depends(get_current_user)) -> NetworkStatusOut:
    return NetworkStatusOut(**NetworkManager("libvirt").status())


@router.get("/network/configuration", response_model=NetworkConfigurationOut)
def network_configuration(user: User = Depends(get_current_user)) -> NetworkConfigurationOut:
    return NetworkConfigurationOut(**NetworkManager("libvirt").configuration())


@router.post("/reconcile")
def reconcile_endpoint(
    db: Session = Depends(get_db), user: User = Depends(require_admin)
) -> dict:
    return reconcile_state(db)
