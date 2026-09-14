from rest_framework.permissions import BasePermission


class IsOwner(BasePermission):
    """
    Object-level permission: only the object's owner can access it.
    Expects the object to have a `user` attribute.
    """

    def has_object_permission(self, request, view, obj):
        return obj.user == request.user
