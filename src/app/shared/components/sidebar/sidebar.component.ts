import { Component, OnInit } from '@angular/core';
import { SidebarService } from '../../services/sidebar.service';
import { FetchCurrentAdminGQL, User } from 'src/graphql/generated';
import { KeycloakService } from 'keycloak-angular';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/auth/auth.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent implements OnInit {
  isSidebarOpened: boolean = true;
  dashboardNav = [];
  currentUser: User;
  isDropdownOpened: boolean = false;

  constructor(
    private sidebarService: SidebarService,
    private fetchCurrentAdminGQL: FetchCurrentAdminGQL,
    private keycloakService: KeycloakService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.getCurrentUser();
    this.sidebarService.isSidebarOpen().subscribe((resp) => {
      this.isSidebarOpened = resp;
    });
  }

  isActive(link: string): boolean {
    return this.router.url === link || this.router.url.startsWith(link);
  }

  getCurrentUser() {
    this.fetchCurrentAdminGQL
      .fetch(
        {},
        {
          fetchPolicy: 'no-cache',
        }
      )
      .subscribe((result) => {
        this.currentUser = result.data.fetchCurrentAdmin as User;

        // Attribution du menu selon le rôle de l'utilisateur
        const roles = this.currentUser.roles ?? [];
        const subscriptionCodes: string[] = (this.currentUser.organization?.subscriptions ?? [])
          .map((s: any) => s?.code)
          .filter(Boolean);
        const isPaymentManagerOnly = roles.length === 1 && roles.includes('PAYMENT_MANAGER');
        if (roles.includes('SUPER_ADMIN')) {
          this.dashboardNav = this.getMenuAdminMossall(roles);
        } else if (isPaymentManagerOnly) {
          this.dashboardNav = this.getMenuPaymentManager(roles);
        } else if (roles.includes('SUPER_ADMIN_ORG')) {
          this.dashboardNav = this.getMenuSuperAdmin(roles, subscriptionCodes);
        } else if (roles.includes('ADMIN')) {
          this.dashboardNav = this.getMenuAdmin(roles);
        } else if (roles.includes('APPROVER')) {
          this.dashboardNav = this.getMenuApprover(roles);
        }
        // console.log({ user: this.currentUser });
      });
  }

  private getSuiviDesValidationsItem() {
    return {
      label: 'Suivi des validations',
      link: '/dashboard/tracking-approvals',
      icon: null,
      imgSrc: 'assets/img/checkmark-done.svg',
    };
  }

  getMenuAdmin(roles: string[]) {
    const items: any[] = [
      {
        label: 'Tableau de bord',
        link: '/dashboard/overview',
        icon: 'dashboard',
      },
      {
        label: 'Liste des demandes',
        link: '/dashboard/requests-list',
        icon: 'list_alt',
        children: [
          {
            label: "Dépannage d'urgence",
            link: '/dashboard/emergency-repair',
            icon: 'build',
          },
          {
            label: 'Avance sur événement',
            link: '/dashboard/event-advance',
            icon: 'event',
          },
          {
            label: 'Avance salariale',
            link: '/dashboard/salary-advance',
            icon: 'attach_money',
          },
          {
            label: 'Avance salariale remboursable mensuellement',
            link: '/dashboard/monthly-repayable-advance',
            icon: 'schedule',
          },
        ],
      },
    ];
    if (roles.includes('APPROVER')) {
      items.push(this.getSuiviDesValidationsItem());
    }
    items.push(
      {
        label: 'Collaborateurs',
        link: '/dashboard/collaborators',
        icon: 'people',
      },
      {
        label: 'Notifications',
        link: '/dashboard/Notifications',
        icon: 'notifications_none',
      },
    );
    if (roles.includes('PAYMENT_MANAGER')) {
      items.push({
        label: 'Paiements',
        link: '/dashboard/organization/payments',
        icon: 'payments',
      });
    }
    items.push({
      label: 'Mon Compte',
      link: '/dashboard/user',
      icon: 'person_outline',
    });
    return items;
  }

  getMenuPaymentManager(roles: string[]) {
    const items: any[] = [
      {
        label: 'Paiement en masse',
        link: '/dashboard/organization/payments',
        icon: 'account_balance_wallet',
      },
    ];
    if (roles.includes('APPROVER')) {
      items.push(this.getSuiviDesValidationsItem());
    }
    items.push(
      {
        label: 'Mon Compte',
        link: '/dashboard/user',
        icon: 'person_outline',
      },
      {
        label: 'Notifications',
        link: '/dashboard/Notifications',
        icon: 'notifications_none',
      },
    );
    return items;
  }

  getMenuSuperAdmin(roles: string[], subscriptionCodes: string[] = []) {
    // La souscription est obligatoire : un onglet n'apparaît que si l'organisation
    // est souscrite à l'offre correspondante.
    const showSalaryAdvance = subscriptionCodes.includes('SALARY_ADVANCE');
    const showBulkPayment = subscriptionCodes.includes('BULK_PAYMENT');

    const orgChildren: any[] = [];
    if (showSalaryAdvance) {
      orgChildren.push({
        label: 'Gestion des avances',
        link: '/dashboard/organization/avances',
        icon: 'admin_panel_settings',
      });
    }
    if (showBulkPayment) {
      orgChildren.push({
        label: 'Gestion des paiements en masse',
        link: '/dashboard/organization/fluxAppro',
        icon: 'approval',
      });
    }

    const items: any[] = [];

    if (showSalaryAdvance) {
      items.push(
        {
          label: 'Tableau de bord',
          link: '/dashboard/overview',
          icon: 'dashboard',
        },
        {
          label: 'Liste des demandes',
          link: '/dashboard/requests-list',
          icon: 'list_alt',
          children: [
            {
              label: "Dépannage d'urgence",
              link: '/dashboard/emergency-repair',
              icon: 'build',
            },
            {
              label: 'Avance sur événement',
              link: '/dashboard/event-advance',
              icon: 'event',
            },
            {
              label: 'Avance salariale',
              link: '/dashboard/salary-advance',
              icon: 'attach_money',
            },
            {
              label: 'Avance salariale remboursable mensuellement',
              link: '/dashboard/monthly-repayable-advance',
              icon: 'schedule',
            },
          ],
        },
      );
    }

    // Le SUPER_ADMIN_ORG agit automatiquement comme gestionnaire de paiement/approbateur
    // dès lors que l'organisation est souscrite au paiement en masse — pas besoin d'avoir
    // littéralement PAYMENT_MANAGER/APPROVER dans son tableau de rôles (voir backend :
    // fetchOrganizationApprovers / #assertApproversBelongToOrg appliquent la même règle).
    if (showBulkPayment) {
      items.push({
        label: 'Paiement en masse',
        link: '/dashboard/organization/payments',
        icon: 'payments',
      });
      items.push(this.getSuiviDesValidationsItem());
    }

    items.push({
      label: 'Administrateurs',
      link: '/dashboard/admins',
      icon: 'person',
    });

    if (showSalaryAdvance) {
      items.push({
        label: 'Collaborateurs',
        link: '/dashboard/collaborators',
        icon: 'people',
      });
    }

    items.push(
      {
        label: 'Notifications',
        link: '/dashboard/Notifications',
        icon: 'notifications_none',
      },
      {
        label: 'Mon Compte',
        link: '/dashboard/user',
        icon: 'person_outline',
      },
      {
        label: 'Organisation',
        link: '/dashboard/organization',
        icon: 'business',
        children: orgChildren,
      },
      {
        label: 'Activités',
        link: '/dashboard/activities',
        icon: 'feed',
      },
    );
    return items;
  }

  getMenuAdminMossall(roles: string[]) {
    const items: any[] = [
      {
        label: 'Tableau de bord',
        link: '/dashboard/admin-overview',
        icon: 'dashboard',
      },
    ];
    if (roles.includes('APPROVER')) {
      items.push(this.getSuiviDesValidationsItem());
    }
    items.push(
      {
        label: 'Société',
        link: '/dashboard/society',
        icon: 'people',
      },
      {
        label: 'Abonnements',
        link: '/dashboard/subscriptions',
        icon: 'auto_awesome',
      },
      {
        label: 'Institutions financières',
        link: '/dashboard/financial_institutions',
        icon: 'people',
      },
      {
        label: 'Administrateurs',
        link: '/dashboard/admin_mossall',
        icon: 'person',
      },
      {
        label: 'PSP',
        link: '/dashboard/psp',
        icon: 'people',
      },
      // {
      //   label: 'Notifications',
      //   link: '/dashboard/Notifications',
      //   icon: 'notifications_none',
      // },
      {
        label: 'Mon Compte',
        link: '/dashboard/user_admin_mossall',
        icon: 'person_outline',
      },
    );
    return items;
  }

    getMenuApprover(roles: string[]) {
      return [
        {
        label: 'Suivi des validations',
        link: '/dashboard/tracking-approvals',
        icon: null,
        imgSrc: 'assets/img/checkmark-done.svg',
        },
        {
          label: 'Mon Compte',
          link: '/dashboard/user',
          icon: 'person_outline',
        },
        {
          label: 'Notifications',
          link: '/dashboard/Notifications',
          icon: 'notifications_none',
        },
      ]
    }

      toggleDropdown(item) {
      if (item?.children) {
        item.isOpen = !item.isOpen; 
      }
    }


    handleClick(item) {
      if (item.children) {
        item.isOpen = !item.isOpen;
            this.router.navigate([item.link]);
      } else {
        this.router.navigate([item.link]);
      }
    }

  logout() {
    this.keycloakService.logout().then((result) => {
      this.router.navigate(['/']);
    });
  }
}